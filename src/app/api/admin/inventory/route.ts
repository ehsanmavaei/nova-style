import { adminRoute } from "@/lib/api/admin-route";
import { NextResponse } from "next/server";
import { requireStaff } from "@/server/auth/require-staff";
import { fetchInventoryRows, type StockFilter } from "@/server/inventory/inventory-list";

function parseStock(url: URL): StockFilter {
  const stock = url.searchParams.get("stock");
  if (stock === "low" || stock === "out" || stock === "in") return stock;
  if (url.searchParams.get("low") === "1") return "low";
  return "all";
}

export const GET = adminRoute(async (req: Request) => {
  const guard = await requireStaff("inventory.read");
  if (!guard.ok) {
    return guard.response;
  }
  const url = new URL(req.url);
  const q = url.searchParams.get("q") ?? undefined;
  const stock = parseStock(url);
  const items = await fetchInventoryRows({ q, stock });
  return NextResponse.json({ items });
});
