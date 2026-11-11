import { describe, expect, it } from "vitest";
import { rialToToman, tomanToRial } from "@/server/payments/toman-rial";

describe("toman rial", () => {
  it("converts toman to rial", () => {
    expect(tomanToRial(50_000)).toBe(500_000);
  });
  it("converts rial back to toman", () => {
    expect(rialToToman(500_000)).toBe(50_000);
  });
});
