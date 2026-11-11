import { describe, expect, it } from "vitest";
import { formatToman, toPersianDigits } from "@/lib/money/format-price";

describe("formatToman", () => {
  it("formats with Persian digits", () => {
    const s = formatToman(1250000);
    expect(s).toMatch(/۱/);
    expect(toPersianDigits("123")).toBe("۱۲۳");
  });
});
