import { OrderStatus, StockReservationStatus } from "@prisma/client";
import { prisma } from "@/server/db/prisma";
import { releaseOrderReservations } from "@/server/inventory/release-reservations";
import { changeOrderStatus } from "./order-status";

export async function cancelStaleUnpaidOrders(now = new Date()) {
  const settings = await prisma.storeSettings.findUnique({ where: { id: 1 } });
  const minutes = settings?.unpaidCancelMinutes ?? 1440;
  const cutoff = new Date(now.getTime() - minutes * 60 * 1000);
  const orders = await prisma.order.findMany({
    where: {
      status: OrderStatus.PENDING_PAYMENT,
      createdAt: { lte: cutoff },
    },
    take: 50,
  });
  let cancelled = 0;
  for (const order of orders) {
    await releaseOrderReservations(order.id);
    await changeOrderStatus({
      orderId: order.id,
      toStatus: OrderStatus.CANCELLED,
      note: "unpaid_auto_cancel",
    });
    await prisma.stockReservation.updateMany({
      where: { orderId: order.id, status: StockReservationStatus.ACTIVE },
      data: { status: StockReservationStatus.RELEASED, closedAt: now },
    });
    cancelled += 1;
  }
  return { cancelled };
}
