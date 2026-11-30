import {
  OrderStatus,
  PaymentStatus,
  StockLogReason,
  StockReservationStatus,
} from "@prisma/client";
import { availableToSell } from "@/lib/inventory/availability";
import { prisma } from "@/server/db/prisma";
import { t } from "@/lib/i18n";
import { sendOrderSms } from "@/server/sms/order-sms";
import { resolveSmsLocaleForOwner } from "@/server/sms/resolve-locale";

export type ApplyPaymentResult = {
  orderId: string;
  needsManualAction: boolean;
  alreadyVerified: boolean;
};

async function consumeReservation(
  tx: Parameters<Parameters<typeof prisma.$transaction>[0]>[0],
  reservationId: string,
  variantId: string,
  quantity: number,
  heldQuantity: number,
  orderNumber: string,
  orderId: string,
  allowBackorder: boolean,
): Promise<{ ok: true } | { ok: false }> {
  const rows = await tx.$queryRaw<
    { id: string; onHand: number; reserved: number }[]
  >`
    SELECT id, "onHand", reserved FROM "ProductVariant"
    WHERE id = ${variantId}::uuid
    FOR UPDATE
  `;
  const variant = rows[0];
  if (!variant) return { ok: false };
  // reserved already includes this order's hold; other orders' holds stay unavailable.
  const reservedByOthers = Math.max(0, variant.reserved - heldQuantity);
  const available = availableToSell(variant.onHand, reservedByOthers);
  if (!allowBackorder && available < quantity) {
    return { ok: false };
  }
  const shipQty = Math.min(variant.onHand, quantity);
  const newOnHand = variant.onHand - shipQty;
  const newReserved = Math.max(0, variant.reserved - heldQuantity);
  await tx.productVariant.update({
    where: { id: variant.id },
    data: { onHand: newOnHand, reserved: newReserved },
  });
  await tx.stockLog.create({
    data: {
      variantId: variant.id,
      oldOnHand: variant.onHand,
      newOnHand,
      oldReserved: variant.reserved,
      newReserved,
      reason: StockLogReason.SALE,
      note: `فروش سفارش ${orderNumber}`,
      orderId,
    },
  });
  await tx.stockReservation.update({
    where: { id: reservationId },
    data: { status: StockReservationStatus.CONSUMED, closedAt: new Date() },
  });
  return { ok: true };
}

async function tryFreshReserve(
  tx: Parameters<Parameters<typeof prisma.$transaction>[0]>[0],
  variantId: string,
  quantity: number,
  orderId: string,
  allowBackorder: boolean,
): Promise<boolean> {
  const rows = await tx.$queryRaw<
    { id: string; onHand: number; reserved: number }[]
  >`
    SELECT id, "onHand", reserved FROM "ProductVariant"
    WHERE id = ${variantId}::uuid
    FOR UPDATE
  `;
  const variant = rows[0];
  if (!variant) return false;
  const available = availableToSell(variant.onHand, variant.reserved);
  if (!allowBackorder && available < quantity) return false;
  const newReserved = variant.reserved + quantity;
  if (!allowBackorder && newReserved > variant.onHand) return false;
  await tx.productVariant.update({
    where: { id: variant.id },
    data: { reserved: newReserved },
  });
  const expiresAt = new Date(Date.now() + 60_000);
  await tx.stockReservation.create({
    data: {
      variantId,
      orderId,
      quantity,
      status: StockReservationStatus.ACTIVE,
      expiresAt,
    },
  });
  return true;
}

export async function applyVerifiedPayment(paymentId: string): Promise<ApplyPaymentResult> {
  const payment = await prisma.payment.findUnique({
    where: { id: paymentId },
    include: {
      order: {
        include: {
          items: true,
          reservations: true,
        },
      },
    },
  });
  if (!payment?.order) {
    throw new Error("payment_not_found");
  }
  if (payment.status === PaymentStatus.VERIFIED) {
    return {
      orderId: payment.orderId,
      needsManualAction: payment.order.needsManualAction,
      alreadyVerified: true,
    };
  }

  let needsManual = false;
  await prisma.$transaction(async (tx) => {
    const locked = await tx.payment.findUnique({ where: { id: paymentId } });
    if (!locked || locked.status === PaymentStatus.VERIFIED) return;

    for (const item of payment.order.items) {
      if (!item.variantId) continue;
      const variant = await tx.productVariant.findUnique({
        where: { id: item.variantId },
        include: { product: { select: { allowBackorder: true } } },
      });
      if (!variant) {
        needsManual = true;
        continue;
      }
      const allowBackorder = variant.product.allowBackorder;
      let reservation = payment.order.reservations.find(
        (r) => r.variantId === item.variantId && r.quantity === item.quantity,
      );
      if (!reservation) {
        reservation = payment.order.reservations.find((r) => r.variantId === item.variantId);
      }

      if (reservation?.status === StockReservationStatus.ACTIVE) {
        const consumed = await consumeReservation(
          tx,
          reservation.id,
          item.variantId,
          item.quantity,
          reservation.quantity,
          payment.order.number,
          payment.orderId,
          allowBackorder,
        );
        if (!consumed.ok) needsManual = true;
      } else {
        const reserved = await tryFreshReserve(
          tx,
          item.variantId,
          item.quantity,
          payment.orderId,
          allowBackorder,
        );
        if (!reserved) {
          needsManual = true;
          continue;
        }
        const fresh = await tx.stockReservation.findFirst({
          where: { orderId: payment.orderId, variantId: item.variantId, status: StockReservationStatus.ACTIVE },
          orderBy: { createdAt: "desc" },
        });
        if (!fresh) {
          needsManual = true;
          continue;
        }
        const consumed = await consumeReservation(
          tx,
          fresh.id,
          item.variantId,
          item.quantity,
          fresh.quantity,
          payment.order.number,
          payment.orderId,
          allowBackorder,
        );
        if (!consumed.ok) needsManual = true;
      }
    }

    await tx.payment.update({
      where: { id: paymentId },
      data: { status: PaymentStatus.VERIFIED, verifiedAt: new Date() },
    });
    await tx.order.update({
      where: { id: payment.orderId },
      data: {
        status: OrderStatus.PAID,
        paidAt: new Date(),
        needsManualAction: needsManual,
        manualActionNote: needsManual
          ? t("order.manualAction.latePaymentStock")
          : null,
      },
    });
    await tx.orderStatusEvent.create({
      data: {
        orderId: payment.orderId,
        fromStatus: OrderStatus.PENDING_PAYMENT,
        toStatus: OrderStatus.PAID,
        note: needsManual ? "late_payment_stock" : null,
      },
    });
  });

  if (needsManual) {
    const settings = await prisma.storeSettings.findUnique({ where: { id: 1 } });
    const phone = settings?.ownerPhone ?? settings?.supportPhone;
    if (phone) {
      const ownerLocale = await resolveSmsLocaleForOwner();
      await sendOrderSms(
        phone,
        "OWNER_NEEDS_ACTION",
        {
          id: payment.order.id,
          number: payment.order.number,
          grandTotal: payment.order.grandTotal,
          locale: ownerLocale,
        },
      );
    }
  }

  return {
    orderId: payment.orderId,
    needsManualAction: needsManual,
    alreadyVerified: false,
  };
}
