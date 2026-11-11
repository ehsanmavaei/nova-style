import { describe, expect, it } from "vitest";
import { effectiveUnitPriceToman, isSalePriceActive } from "@/lib/catalog/sale-price";

describe("sale price window", () => {
  const base = {
    price: 100_000,
    salePrice: 80_000,
    saleStartsAt: new Date("2025-01-01T00:00:00.000Z"),
    saleEndsAt: new Date("2025-12-31T23:59:59.000Z"),
  };

  it("applies sale inside window", () => {
    const at = new Date("2025-06-01T12:00:00.000Z");
    expect(isSalePriceActive(base, at)).toBe(true);
    expect(effectiveUnitPriceToman(base, at)).toBe(80_000);
  });

  it("uses regular price before window", () => {
    const at = new Date("2024-12-01T00:00:00.000Z");
    expect(effectiveUnitPriceToman(base, at)).toBe(100_000);
  });

  it("uses regular price after window", () => {
    const at = new Date("2026-01-01T00:00:00.000Z");
    expect(effectiveUnitPriceToman(base, at)).toBe(100_000);
  });

  it("ignores sale when not cheaper than price", () => {
    const at = new Date("2025-06-01T00:00:00.000Z");
    expect(
      effectiveUnitPriceToman(
        { ...base, salePrice: 120_000 },
        at,
      ),
    ).toBe(100_000);
  });
});
