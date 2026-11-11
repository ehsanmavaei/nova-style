import { describe, expect, it } from "vitest";
import { isValidIrMobile, normalizeIrMobile } from "@/lib/validation/phone";

describe("isValidIrMobile", () => {
  it("accepts 09xxxxxxxxx", () => {
    expect(isValidIrMobile("09121234567")).toBe(true);
  });
  it("rejects invalid lengths", () => {
    expect(isValidIrMobile("0912123456")).toBe(false);
  });
  it("normalizes spaces", () => {
    expect(normalizeIrMobile(" 09121234567 ")).toBe("09121234567");
  });
});
