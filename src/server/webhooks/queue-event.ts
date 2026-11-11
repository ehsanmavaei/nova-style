import type { Prisma } from "@prisma/client";
import { prisma } from "@/server/db/prisma";
import { scheduleWebhookDeliveryJob } from "@/jobs/schedule-webhook-delivery";

export async function queueWebhookEvent(event: string, payload: Record<string, unknown>): Promise<void> {
  const endpoints = await prisma.webhookEndpoint.findMany({
    where: { isActive: true, events: { has: event } },
  });
  if (!endpoints.length) {
    return;
  }
  for (const endpoint of endpoints) {
    const delivery = await prisma.webhookDelivery.create({
      data: {
        endpointId: endpoint.id,
        event,
        payload: payload as Prisma.InputJsonValue,
        status: "PENDING",
        attempts: 0,
        nextAttemptAt: new Date(),
      },
    });
    await scheduleWebhookDeliveryJob(delivery.id, 0);
  }
}
