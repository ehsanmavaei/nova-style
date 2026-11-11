import { Queue } from "bullmq";
import { createBullMqConnection } from "./bullmq-redis";

let queue: Queue | null = null;

function getQueue(): Queue {
  if (!queue) {
    queue = new Queue("default", { connection: createBullMqConnection() });
  }
  return queue;
}

export async function scheduleReservationReleaseJob(orderId: string, expiresAt: Date): Promise<void> {
  const override = process.env.RESERVATION_RELEASE_DELAY_MS;
  const delay =
    override != null && override !== ""
      ? Math.max(0, Number(override))
      : Math.max(0, expiresAt.getTime() - Date.now());
  await getQueue().add(
    "releaseReservation",
    { orderId },
    {
      jobId: `release-reservation-${orderId}`,
      delay,
      removeOnComplete: true,
      removeOnFail: 50,
    },
  );
}
