import { describe, expect, it } from "vitest";
import { memoryRateLimit } from "@/server/rate-limit/memory";

describe("memoryRateLimit", () => {
  it("allows up to max then blocks within window", () => {
    const key = `test-${Math.random()}`;
    expect(memoryRateLimit(key, 2, 10_000).allowed).toBe(true);
    expect(memoryRateLimit(key, 2, 10_000).allowed).toBe(true);
    expect(memoryRateLimit(key, 2, 10_000).allowed).toBe(false);
  });
});
