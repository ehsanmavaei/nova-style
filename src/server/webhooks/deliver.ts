import { WebhookDeliveryStatus } from "@prisma/client";
import { prisma } from "@/server/db/prisma";
import { signWebhookPayload } from "./sign";

const MAX_ATTEMPTS = 5;

function nextDelayMs(attempts: number): number {
  return Math.min(60_000 * 2 ** attempts, 3_600_000);
}

export async function deliverWebhook(deliveryId: string): Promise<{ ok: boolean; status: string }> {
  const delivery = await prisma.webhookDelivery.findUnique({
    where: { id: deliveryId },
    include: { endpoint: true },
  });
  if (!delivery || !delivery.endpoint.isActive) {
    return { ok: false, status: "missing" };
  }
  if (delivery.status === WebhookDeliveryStatus.SUCCESS) {
    return { ok: true, status: "already_success" };
  }
  const body = JSON.stringify({
    id: delivery.id,
    event: delivery.event,
    payload: delivery.payload,
    createdAt: delivery.createdAt.toISOString(),
  });
  const signature = signWebhookPayload(delivery.endpoint.secretCiphertext, body);
  let responseOk = false;
  let errorText: string | null = null;
  try {
    const res = await fetch(delivery.endpoint.url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Webhook-Signature": signature,
      },
      body,
    });
    responseOk = res.ok;
    if (!res.ok) {
      errorText = await res.text().catch(() => `http_${res.status}`);
    }
  } catch (e) {
    errorText = e instanceof Error ? e.message : "fetch_failed";
  }

  const attempts = delivery.attempts + 1;
  if (responseOk) {
    await prisma.webhookDelivery.update({
      where: { id: deliveryId },
      data: {
        status: WebhookDeliveryStatus.SUCCESS,
        attempts,
        nextAttemptAt: null,
      },
    });
    return { ok: true, status: "success" };
  }

  if (attempts >= MAX_ATTEMPTS) {
    await prisma.webhookDelivery.update({
      where: { id: deliveryId },
      data: {
        status: WebhookDeliveryStatus.FAILED,
        attempts,
        nextAttemptAt: null,
        payload: {
          ...(delivery.payload as object),
          _lastError: errorText,
        },
      },
    });
    return { ok: false, status: "failed" };
  }

  const nextAt = new Date(Date.now() + nextDelayMs(attempts));
  await prisma.webhookDelivery.update({
    where: { id: deliveryId },
    data: {
      status: WebhookDeliveryStatus.PENDING,
      attempts,
      nextAttemptAt: nextAt,
      payload: {
        ...(delivery.payload as object),
        _lastError: errorText,
      },
    },
  });
  const { scheduleWebhookDeliveryJob } = await import("@/jobs/schedule-webhook-delivery");
  await scheduleWebhookDeliveryJob(deliveryId, nextDelayMs(attempts));
  return { ok: false, status: "retry_scheduled" };
}
