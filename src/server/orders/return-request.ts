import { OrderStatus, ReturnRequestStatus, StockLogReason } from "@prisma/client";
import { prisma } from "@/server/db/prisma";
import { changeOrderStatus } from "./order-status";

export async function customerCreateReturn(input: {
  customerId: string;
  orderId: string;
  orderItemIds: { orderItemId: string; quantity: number }[];
  reason?: string;
  customerNote?: string;
}) {
  const order = await prisma.order.findFirst({
    where: { id: input.orderId, customerId: input.customerId },
    include: { items: true },
  });
  if (!order) throw new Error("order_not_found");
  const returnable: OrderStatus[] = [
    OrderStatus.DELIVERED,
    OrderStatus.SHIPPED,
    OrderStatus.PAID,
    OrderStatus.PROCESSING,
  ];
  if (!returnable.includes(order.status)) {
    throw new Error("not_returnable");
  }
  const req = await prisma.returnRequest.create({
    data: {
      orderId: order.id,
      customerId: input.customerId,
      reason: input.reason?.trim() || null,
      customerNote: input.customerNote?.trim() || null,
      items: {
        create: input.orderItemIds.map((i) => ({
          orderItemId: i.orderItemId,
          quantity: i.quantity,
        })),
      },
    },
  });
  if (order.status !== OrderStatus.RETURN_REQUESTED) {
    await changeOrderStatus({ orderId: order.id, toStatus: OrderStatus.RETURN_REQUESTED });
  }
  return { id: req.id };
}

export async function staffResolveReturn(input: {
  returnId: string;
  staffId: string;
  approve: boolean;
  restock: boolean;
  staffNote?: string;
}) {
  const row = await prisma.returnRequest.findUnique({
    where: { id: input.returnId },
    include: { items: { include: { orderItem: true } }, order: true },
  });
  if (!row || row.status !== ReturnRequestStatus.PENDING) throw new Error("invalid_return");

  await prisma.$transaction(async (tx) => {
    await tx.returnRequest.update({
      where: { id: row.id },
      data: {
        status: input.approve ? ReturnRequestStatus.APPROVED : ReturnRequestStatus.REJECTED,
        restock: input.restock,
        staffNote: input.staffNote?.trim() || null,
        resolvedAt: new Date(),
      },
    });
    if (input.approve && input.restock) {
      for (const item of row.items) {
        if (!item.orderItem.variantId) continue;
        const v = await tx.productVariant.findUnique({ where: { id: item.orderItem.variantId } });
        if (!v) continue;
        const newOnHand = v.onHand + item.quantity;
        await tx.productVariant.update({
          where: { id: v.id },
          data: { onHand: newOnHand },
        });
        await tx.stockLog.create({
          data: {
            variantId: v.id,
            oldOnHand: v.onHand,
            newOnHand,
            oldReserved: v.reserved,
            newReserved: v.reserved,
            reason: StockLogReason.RETURN,
            note: `مرجوعی سفارش ${row.order.number}`,
            orderId: row.orderId,
          },
        });
      }
    }
  });
  if (input.approve) {
    await changeOrderStatus({
      orderId: row.orderId,
      toStatus: OrderStatus.RETURNED,
      staffId: input.staffId,
    });
  }
  return { ok: true };
}
