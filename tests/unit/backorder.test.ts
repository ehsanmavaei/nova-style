import { describe, expect, it } from "vitest";
import {
  availableToSell,
  canFulfillWithoutBackorder,
  canIncreaseReserved,
  isLowStock,
} from "@/lib/inventory/availability";

describe("inventory availability", () => {
  it("computes available stock", () => {
    expect(availableToSell(10, 3)).toBe(7);
    expect(availableToSell(2, 5)).toBe(0);
  });

  it("flags low stock against threshold", () => {
    expect(isLowStock(2, 5)).toBe(true);
    expect(isLowStock(10, 5)).toBe(false);
    expect(isLowStock(3, 0)).toBe(false);
  });

  it("respects backorder flag", () => {
    expect(canFulfillWithoutBackorder(5, 2, 10, false)).toBe(false);
    expect(canFulfillWithoutBackorder(5, 2, 3, false)).toBe(true);
    expect(canFulfillWithoutBackorder(0, 0, 99, true)).toBe(true);
  });

  it("blocks reserved above on_hand without backorder", () => {
    expect(canIncreaseReserved(5, 2, 4, false)).toBe(false);
    expect(canIncreaseReserved(5, 2, 3, false)).toBe(true);
    expect(canIncreaseReserved(2, 0, 50, true)).toBe(true);
  });
});
