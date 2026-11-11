import { describe, expect, it } from "vitest";
import argon2 from "argon2";

describe("Argon2 password hashing", () => {
  it("verifies the same password", async () => {
    const hash = await argon2.hash("secret123", { type: argon2.argon2id });
    await expect(argon2.verify(hash, "secret123")).resolves.toBe(true);
    await expect(argon2.verify(hash, "wrong")).resolves.toBe(false);
  });
});
