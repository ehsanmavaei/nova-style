import "dotenv/config";

import { Worker, Queue } from "bullmq";
import { createBullMqConnection } from "./bullmq-redis";
import { runJob } from "./processors";

let connection;
try {
  connection = createBullMqConnection();
} catch {
  console.error("REDIS_URL is not set. Worker exiting.");
  process.exit(1);
}

const worker = new Worker(
  "default",
  async (job) => {
    const result = await runJob(job.name, job.data as Record<string, unknown>);
    await job.updateProgress(100);
    return result;
  },
  { connection, concurrency: 1 },
);

worker.on("failed", (job, err) => {
  console.error("[worker] failed", job?.id, err);
});

const queue = new Queue("default", { connection });
void queue.add(
  "lowStockScan",
  {},
  {
    repeat: { pattern: "0 */6 * * *" },
    jobId: "low-stock-scan-repeat",
    removeOnComplete: true,
    removeOnFail: 50,
  },
);
void queue.add(
  "reservationExpiryScan",
  {},
  {
    repeat: { pattern: "* * * * *" },
    jobId: "reservation-expiry-scan",
    removeOnComplete: true,
    removeOnFail: 50,
  },
);
void queue.add(
  "unpaidOrderCancelScan",
  {},
  {
    repeat: { pattern: "0 * * * *" },
    jobId: "unpaid-order-cancel-scan",
    removeOnComplete: true,
    removeOnFail: 50,
  },
);

console.info("BullMQ worker listening on queue \"default\"");
