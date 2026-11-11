import { OrderStatus, RefundKind, StockLogReason } from "@prisma/client";
import { prisma } from "@/server/db/prisma";
import { applyRefundStatus } from "./order-status";

export async function createOrderRefund(input: {
  orderId: string;
  staffId: string;
  amount: number;
  kind: RefundKind;
  reason?: string;
  restock: boolean;
}) {
  const order = await prisma.order.findUnique({
    where: { id: input.orderId },
    include: { items: true, payments: { where: { status: "VERIFIED" } } },
  });
  if (!order) throw new Error("order_not_found");
  const payment = order.payments[0];
  if (!payment) throw new Error("payment_not_found");
  if (input.amount <= 0 || input.amount > payment.amount) throw new Error("invalid_amount");

  await prisma.$transaction(async (tx) => {
    await tx.refund.create({
      data: {
        orderId: order.id,
        paymentId: payment.id,
        amount: input.amount,
        kind: input.kind,
        reason: input.reason?.trim() || null,
        restock: input.restock,
        staffId: input.staffId,
      },
    });
    if (input.restock) {
      for (const item of order.items) {
        if (!item.variantId) continue;
        const rows = await tx.$queryRaw<{ id: string; onHand: number; reserved: number }[]>`
          SELECT id, "onHand", reserved FROM "ProductVariant"
          WHERE id = ${item.variantId}::uuid FOR UPDATE
        `;
        const row = rows[0];
        if (!row) continue;
        const qty = Math.min(item.quantity, input.kind === RefundKind.FULL ? item.quantity : item.quantity);
        const newOnHand = row.onHand + qty;
        await tx.productVariant.update({
          where: { id: row.id },
          data: { onHand: newOnHand },
        });
        await tx.stockLog.create({
          data: {
            variantId: row.id,
            oldOnHand: row.onHand,
            newOnHand,
            oldReserved: row.reserved,
            newReserved: row.reserved,
            reason: StockLogReason.REFUND,
            note: `بازگشت وجه سفارش ${order.number}`,
            orderId: order.id,
          },
        });
      }
    }
  });

  await applyRefundStatus(order.id, input.kind, input.staffId);
  if (order.status !== OrderStatus.REFUNDED && input.kind === RefundKind.FULL) {
    await prisma.order.update({
      where: { id: order.id },
      data: { status: OrderStatus.REFUNDED },
    });
  }
  return { ok: true };
}
