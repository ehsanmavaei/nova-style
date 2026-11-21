import { describe, expect, it } from "vitest";
import { formatMoney, formatQuantity } from "@/lib/i18n/format";

describe("i18n format helpers", () => {
  it("formats FA money with Persian digits", () => {
    expect(formatMoney(12500, "fa")).toMatch(/۱/);
  });

  it("formats EN money with Latin digits and Toman", () => {
    expect(formatMoney(12500, "en")).toBe("12,500 Toman");
  });

  it("formats EN quantities with Latin digits", () => {
    expect(formatQuantity(42, "en")).toBe("42");
  });
});