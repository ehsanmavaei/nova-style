import Redis from "ioredis";

/** BullMQ needs its own ioredis instance (not the shared Prisma-side singleton). */
export function createBullMqConnection(): Redis {
  const url = process.env.REDIS_URL;
  if (!url) {
    throw new Error("REDIS_URL is not set");
  }
  return new Redis(url, { maxRetriesPerRequest: null });
}
