type Entry = { count: number; resetAt: number };

const store = new Map<string, Entry>();

/**
 * Sliding-window style counter for dev/tests without Redis.
 * Not for production.
 */
export function memoryRateLimit(
  key: string,
  max: number,
  windowMs: number,
): { allowed: boolean; remaining: number } {
  const now = Date.now();
  let e = store.get(key);
  if (!e || now >= e.resetAt) {
    e = { count: 1, resetAt: now + windowMs };
    store.set(key, e);
    return { allowed: true, remaining: max - 1 };
  }
  if (e.count >= max) {
    return { allowed: false, remaining: 0 };
  }
  e.count += 1;
  return { allowed: true, remaining: max - e.count };
}
