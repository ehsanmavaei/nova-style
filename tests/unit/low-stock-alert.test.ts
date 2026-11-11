import { describe, expect, it } from "vitest";
import { lowStockAlertAction } from "@/lib/inventory/low-stock-alert";

describe("low stock alert arming", () => {
  it("notifies once until stock recovers", () => {
    expect(lowStockAlertAction(2, 5, false)).toBe("notify");
    expect(lowStockAlertAction(2, 5, true)).toBe("hold");
    expect(lowStockAlertAction(10, 5, true)).toBe("disarm");
    expect(lowStockAlertAction(10, 5, false)).toBe("idle");
  });
});
