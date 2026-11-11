import { OrderStatus, StockLogReason, StockReservationStatus } from "@prisma/client";
import { prisma } from "@/server/db/prisma";

export type ReleaseResult = { released: number; skipped: number };

async function releaseOneReservation(
  reservation: {
    id: string;
    orderId: string;
    quantity: number;
    variantId: string;
    order: { number: string; status: OrderStatus };
  },
  now: Date,
): Promise<boolean> {
  if (reservation.order.status !== OrderStatus.PENDING_PAYMENT) {
    return false;
  }
  await prisma.$transaction(async (tx) => {
    const locked = await tx.$queryRaw<{ id: string; onHand: number; reserved: number }[]>`
      SELECT id, "onHand", reserved FROM "ProductVariant"
      WHERE id = ${reservation.variantId}::uuid
      FOR UPDATE
    `;
    const variant = locked[0];
    if (!variant) {
      throw new Error("variant_missing");
    }
    const newReserved = Math.max(0, variant.reserved - reservation.quantity);
    await tx.productVariant.update({
      where: { id: variant.id },
      data: { reserved: newReserved },
    });
    await tx.stockLog.create({
      data: {
        variantId: variant.id,
        oldOnHand: variant.onHand,
        newOnHand: variant.onHand,
        oldReserved: variant.reserved,
        newReserved,
        reason: StockLogReason.RELEASE,
        note: `انقضای رزرو سفارش ${reservation.order.number}`,
        orderId: reservation.orderId,
      },
    });
    await tx.stockReservation.update({
      where: { id: reservation.id },
      data: { status: StockReservationStatus.RELEASED, closedAt: now },
    });
  });
  return true;
}

export async function releaseOrderReservations(orderId: string): Promise<number> {
  const now = new Date();
  const rows = await prisma.stockReservation.findMany({
    where: { orderId, status: StockReservationStatus.ACTIVE },
    include: { order: true },
  });
  let n = 0;
  for (const row of rows) {
    if (await releaseOneReservation(row, now)) {
      n += 1;
    }
  }
  return n;
}

export async function releaseExpiredReservations(now = new Date()): Promise<ReleaseResult> {
  const rows = await prisma.stockReservation.findMany({
    where: {
      status: StockReservationStatus.ACTIVE,
      expiresAt: { lte: now },
      order: { status: OrderStatus.PENDING_PAYMENT },
    },
    include: { order: true },
    take: 200,
  });

  let released = 0;
  let skipped = 0;
  for (const reservation of rows) {
    try {
      if (await releaseOneReservation(reservation, now)) {
        released += 1;
      } else {
        skipped += 1;
      }
    } catch {
      skipped += 1;
    }
  }
  return { released, skipped };
}
