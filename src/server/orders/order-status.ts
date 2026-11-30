import { OrderStatus, RefundKind } from "@prisma/client";
import { OrderStatusError } from "./order-status-error";
import { prisma } from "@/server/db/prisma";
import { sendOrderSms } from "@/server/sms/order-sms";
import { logActivity } from "@/server/activity/write";
import { queueWebhookEvent } from "@/server/webhooks/queue-event";
import { notifyOwnerTelegram } from "@/server/telegram/notify-owner";

const TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  PENDING_PAYMENT: [OrderStatus.PAID, OrderStatus.CANCELLED],
  PAID: [OrderStatus.PROCESSING, OrderStatus.CANCELLED, OrderStatus.REFUNDED, OrderStatus.RETURN_REQUESTED],
  PROCESSING: [OrderStatus.SHIPPED, OrderStatus.CANCELLED, OrderStatus.REFUNDED, OrderStatus.RETURN_REQUESTED],
  SHIPPED: [OrderStatus.DELIVERED, OrderStatus.RETURN_REQUESTED, OrderStatus.REFUNDED],
  DELIVERED: [OrderStatus.RETURN_REQUESTED, OrderStatus.REFUNDED],
  CANCELLED: [],
  REFUNDED: [],
  RETURN_REQUESTED: [OrderStatus.RETURNED, OrderStatus.PROCESSING, OrderStatus.REFUNDED],
  RETURNED: [OrderStatus.REFUNDED],
};

export function canTransition(from: OrderStatus, to: OrderStatus): boolean {
  if (from === to) return true;
  return TRANSITIONS[from]?.includes(to) ?? false;
}

type ChangeInput = {
  orderId: string;
  toStatus: OrderStatus;
  staffId?: string;
  note?: string;
  trackingCode?: string;
};

export async function changeOrderStatus(input: ChangeInput) {
  const order = await prisma.order.findUnique({ where: { id: input.orderId } });
  if (!order) {
    throw new OrderStatusError("not_found", 404);
  }
  if (!canTransition(order.status, input.toStatus)) {
    throw new OrderStatusError("invalid_transition", 409);
  }

  const updated = await prisma.$transaction(async (tx) => {
    const row = await tx.order.update({
      where: { id: input.orderId },
      data: {
        status: input.toStatus,
        trackingCode: input.trackingCode ?? undefined,
        shippedAt: input.toStatus === OrderStatus.SHIPPED ? new Date() : undefined,
        deliveredAt: input.toStatus === OrderStatus.DELIVERED ? new Date() : undefined,
        cancelledAt: input.toStatus === OrderStatus.CANCELLED ? new Date() : undefined,
      },
    });
    await tx.orderStatusEvent.create({
      data: {
        orderId: input.orderId,
        fromStatus: order.status,
        toStatus: input.toStatus,
        staffId: input.staffId ?? null,
        note: input.note?.trim() || null,
      },
    });
    return row;
  });

  const orderSms = {
    id: updated.id,
    number: updated.number,
    grandTotal: updated.grandTotal,
    locale: updated.locale === "en" ? "en" : "fa",
    trackingCode: updated.trackingCode,
  } as const;
  if (input.toStatus === OrderStatus.SHIPPED && updated.trackingCode) {
    await sendOrderSms(updated.phone, "SHIPPED", orderSms);
  }
  if (input.toStatus === OrderStatus.DELIVERED) {
    await sendOrderSms(updated.phone, "DELIVERED", orderSms);
  }

  if (input.staffId) {
    await logActivity({
      staffId: input.staffId,
      action: "status_change",
      entityType: "order",
      entityId: input.orderId,
      diff: { from: order.status, to: input.toStatus, note: input.note ?? null },
    });
  }

  await queueWebhookEvent("order.status_changed", {
    orderId: updated.id,
    number: updated.number,
    fromStatus: order.status,
    toStatus: updated.status,
    grandTotal: updated.grandTotal,
  });

  try {
    await notifyOwnerTelegram(
      `وضعیت سفارش ${updated.number}: ${order.status} → ${updated.status}`,
    );
  } catch {
    /* optional channel */
  }

  return updated;
}

export async function markOrderPaid(orderId: string, note?: string) {
  return changeOrderStatus({ orderId, toStatus: OrderStatus.PAID, note });
}

export async function applyRefundStatus(orderId: string, kind: RefundKind, staffId: string) {
  if (kind === RefundKind.FULL) {
    return changeOrderStatus({
      orderId,
      toStatus: OrderStatus.REFUNDED,
      staffId,
      note: "full_refund",
    });
  }
  const order = await prisma.order.findUnique({ where: { id: orderId } });
  if (!order) throw new OrderStatusError("not_found", 404);
  if (order.status === OrderStatus.REFUNDED) return order;
  return order;
}
