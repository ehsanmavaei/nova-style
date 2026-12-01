import { LocaleDate } from "@/components/ui/locale-date";
import { Card } from "@/components/ui/card";
import { stockLogReasonLabel } from "@/lib/inventory/stock-log-reason-labels";
import { localizeStockLogNote } from "@/lib/inventory/stock-log-note";
import type { ShopLocale } from "@/i18n/config";
import { t } from "@/lib/i18n";
import { prisma } from "@/server/db/prisma";
import { getAdminRscI18n } from "@/lib/i18n/admin-server-i18n";

export default async function AdminInventoryLogPage() {
  const { st, locale, money, qty, date } = await getAdminRscI18n();
  const rows = await prisma.stockLog.findMany({
    orderBy: { createdAt: "desc" },
    take: 100,
    include: {
      variant: { select: { sku: true, product: { select: { name: true } } } },
      staff: { select: { name: true } },
      order: { select: { number: true } },
    },
  });

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold text-gray-900">{st("inventory.logTitle")}</h1>
      <Card className="overflow-x-auto p-0">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-100 text-start text-gray-600">
              <th className="p-3">{st("inventory.logWhen")}</th>
              <th className="p-3">{st("inventory.product")}</th>
              <th className="p-3">{st("inventory.sku")}</th>
              <th className="p-3">{st("inventory.onHand")}</th>
              <th className="p-3">{st("inventory.reason")}</th>
              <th className="p-3">{st("inventory.logNote")}</th>
              <th className="p-3">{st("inventory.logStaff")}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className="border-b border-gray-50">
                <td className="p-3">
                  <LocaleDate value={r.createdAt} withTime />
                </td>
                <td className="p-3">{r.variant.product.name}</td>
                <td className="p-3" dir="ltr">
                  {r.variant.sku}
                </td>
                <td className="p-3" dir="ltr">
                  {r.oldOnHand} → {r.newOnHand}
                </td>
                <td className="p-3">{stockLogReasonLabel(r.reason)}</td>
                <td className="p-3">
                  {localizeStockLogNote(r.note, locale as ShopLocale, r.order?.number) || "—"}
                </td>
                <td className="p-3">{r.staff?.name ?? "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}
