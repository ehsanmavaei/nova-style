import { describe, expect, it } from "vitest";
import {
  reportSalesByCategory,
  reportSalesByCoupon,
  reportSalesByCustomer,
  reportSalesByDay,
  reportSalesByMonth,
  reportSalesByProduct,
  reportStockValuation,
} from "@/server/reports/sales";

describe("stage 8 sales reports", () => {
  const from = new Date(Date.now() - 30 * 86_400_000);
  const to = new Date();

  it("report helpers return arrays", async () => {
    expect(Array.isArray(await reportSalesByDay(from, to))).toBe(true);
    expect(Array.isArray(await reportSalesByMonth(from, to))).toBe(true);
    expect(Array.isArray(await reportSalesByProduct(from, to))).toBe(true);
    expect(Array.isArray(await reportSalesByCategory(from, to))).toBe(true);
    expect(Array.isArray(await reportSalesByCoupon(from, to))).toBe(true);
    expect(Array.isArray(await reportSalesByCustomer(from, to))).toBe(true);
    expect(Array.isArray(await reportStockValuation())).toBe(true);
  });
});
