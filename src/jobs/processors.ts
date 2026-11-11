import { runLowStockScan } from "@/server/inventory/low-stock-scan";
import {
  releaseExpiredReservations,
  releaseOrderReservations,
} from "@/server/inventory/release-reservations";
import { cancelStaleUnpaidOrders } from "@/server/orders/cancel-unpaid";
import { deliverWebhook } from "@/server/webhooks/deliver";

export async function runJob(jobName: string, data: Record<string, unknown>) {
  if (jobName === "lowStockScan") {
    return runLowStockScan();
  }
  if (jobName === "releaseReservation") {
    const orderId = String(data.orderId ?? "");
    const released = await releaseOrderReservations(orderId);
    return { released };
  }
  if (jobName === "reservationExpiryScan") {
    return releaseExpiredReservations();
  }
  if (jobName === "unpaidOrderCancelScan") {
    return cancelStaleUnpaidOrders();
  }
  if (jobName === "deliverWebhook") {
    const deliveryId = String(data.deliveryId ?? "");
    return deliverWebhook(deliveryId);
  }
  return { ok: true };
}
