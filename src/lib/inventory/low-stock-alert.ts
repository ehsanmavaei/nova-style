import { isLowStock } from "@/lib/inventory/availability";

export type LowStockAlertAction = "notify" | "hold" | "disarm" | "idle";

export function lowStockAlertAction(
  available: number,
  threshold: number,
  alertActive: boolean,
): LowStockAlertAction {
  const low = isLowStock(available, threshold);
  if (!low) {
    return alertActive ? "disarm" : "idle";
  }
  if (alertActive) {
    return "hold";
  }
  return "notify";
}
