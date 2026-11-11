import { Queue } from "bullmq";
import { createBullMqConnection } from "./bullmq-redis";

let queue: Queue | null = null;

function getQueue(): Queue {
  if (!queue) {
    queue = new Queue("default", { connection: createBullMqConnection() });
  }
  return queue;
}

export async function scheduleWebhookDeliveryJob(deliveryId: string, delayMs = 0): Promise<void> {
  await getQueue().add(
    "deliverWebhook",
    { deliveryId },
    {
      jobId: `webhook-delivery-${deliveryId}`,
      delay: Math.max(0, delayMs),
      removeOnComplete: true,
      removeOnFail: 100,
    },
  );
}
