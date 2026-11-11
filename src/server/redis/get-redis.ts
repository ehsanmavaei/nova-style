import Redis from "ioredis";

const globalForRedis = globalThis as unknown as { redis?: Redis };

export function getRedis(): Redis {
  const url = process.env.REDIS_URL;
  if (!url) {
    throw new Error("REDIS_URL is not set");
  }
  if (globalForRedis.redis) {
    return globalForRedis.redis;
  }
  const client = new Redis(url, { maxRetriesPerRequest: 2, enableReadyCheck: true });
  if (process.env.NODE_ENV !== "production") {
    globalForRedis.redis = client;
  }
  return client;
}

export function hasRedis(): boolean {
  return Boolean(process.env.REDIS_URL);
}
