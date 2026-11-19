import { FaDate } from "@/components/ui/fa-date";
import { Card } from "@/components/ui/card";
import { stockLogReasonLabel } from "@/lib/inventory/stock-log-reason-labels";
import { t } from "@/lib/i18n";
import { prisma } from "@/server/db/prisma";

export default async function AdminInventoryLogPage() {
  const rows = await prisma.stockLog.findMany({
    orderBy: { createdAt: "desc" },
    take: 100,
    include: {
      variant: { select: { sku: true, product: { select: { name: true } } } },
      staff: { select: { name: true } },
    },
  });

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold text-gray-900">{t("inventory.logTitle")}</h1>
      <Card className="overflow-x-auto p-0">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-100 text-start text-gray-600">
              <th className="p-3">{t("inventory.logWhen")}</th>
              <th className="p-3">{t("inventory.product")}</th>
              <th className="p-3">{t("inventory.sku")}</th>
              <th className="p-3">{t("inventory.onHand")}</th>
              <th className="p-3">{t("inventory.reason")}</th>
              <th className="p-3">{t("inventory.logNote")}</th>
              <th className="p-3">{t("inventory.logStaff")}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className="border-b border-gray-50">
                <td className="p-3">
                  <FaDate value={r.createdAt} withTime />
                </td>
                <td className="p-3">{r.variant.product.name}</td>
                <td className="p-3" dir="ltr">
                  {r.variant.sku}
                </td>
                <td className="p-3" dir="ltr">
                  {r.oldOnHand} → {r.newOnHand}
                </td>
                <td className="p-3">{stockLogReasonLabel(r.reason)}</td>
                <td className="p-3">{r.note ?? ""}</td>
                <td className="p-3">{r.staff?.name ?? "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}
