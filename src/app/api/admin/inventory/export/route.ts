import { adminRoute } from "@/lib/api/admin-route";
import { NextResponse } from "next/server";
import { requireStaff } from "@/server/auth/require-staff";
import {
  fetchInventoryRows,
  inventoryRowsToCsv,
  type StockFilter,
} from "@/server/inventory/inventory-list";

function parseStock(v: string | null): StockFilter {
  if (v === "low" || v === "out" || v === "in") return v;
  return "all";
}

export const GET = adminRoute(async (req: Request) => {
  const guard = await requireStaff("inventory.read");
  if (!guard.ok) {
    return guard.response;
  }
  const url = new URL(req.url);
  const q = url.searchParams.get("q") ?? undefined;
  const stock = parseStock(url.searchParams.get("stock"));
  const rows = await fetchInventoryRows({ q, stock });
  const csv = inventoryRowsToCsv(rows);
  return new NextResponse(`\uFEFF${csv}`, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="inventory-export.csv"',
    },
  });
});
