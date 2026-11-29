import { t } from "@/lib/i18n";
import type { StockFilter } from "@/lib/inventory/stock-filter";
import { Card } from "@/components/ui/card";
import { InventoryAdjustForm } from "@/components/admin/inventory/inventory-adjust-form";
import { InventoryToolbar } from "@/components/admin/inventory/inventory-toolbar";
import { fetchInventoryRows } from "@/server/inventory/inventory-list";
import { getAdminRscI18n } from "@/lib/i18n/admin-server-i18n";

type Props = {
  searchParams: Promise<{ q?: string; stock?: string; low?: string }>;
};

function parseStock(sp: { stock?: string; low?: string }): StockFilter {
  const stock = sp.stock;
  if (stock === "low" || stock === "out" || stock === "in") return stock;
  if (sp.low === "1") return "low";
  return "all";
}

export default async function AdminInventoryPage({ searchParams }: Props) {
  const { st, locale, money, qty, date } = await getAdminRscI18n();
  const sp = await searchParams;
  const q = sp.q ?? "";
  const stock = parseStock(sp);
  const rows = await fetchInventoryRows({ q, stock });

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold text-gray-900">{st("inventory.title")}</h1>
      <InventoryToolbar stock={stock} q={q} />
      <Card className="overflow-x-auto p-0">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-100 text-start text-gray-600">
              <th className="p-3">{st("inventory.product")}</th>
              <th className="p-3">{st("inventory.sku")}</th>
              <th className="p-3">{st("inventory.onHand")}</th>
              <th className="p-3">{st("inventory.reserved")}</th>
              <th className="p-3">{st("inventory.available")}</th>
              <th className="p-3">{st("inventory.adjustAction")}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.variantId} className={row.isLow ? "bg-amber-50/80" : ""}>
                <td className="p-3">{row.productName}</td>
                <td className="p-3" dir="ltr">
                  {row.sku}
                </td>
                <td className="p-3" dir="ltr">
                  {row.onHand}
                </td>
                <td className="p-3" dir="ltr">
                  {row.reserved}
                </td>
                <td className="p-3" dir="ltr">
                  {row.available}
                </td>
                <td className="p-3">
                  <InventoryAdjustForm variantId={row.variantId} currentOnHand={row.onHand} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}
