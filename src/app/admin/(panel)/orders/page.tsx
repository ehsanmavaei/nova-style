import Link from "next/link";
import { FaDate } from "@/components/ui/fa-date";
import { OrderStatusBadge } from "@/components/admin/order-status-badge";
import { prisma } from "@/server/db/prisma";
import { formatToman } from "@/lib/money/format-price";
import { t } from "@/lib/i18n";

export default async function AdminOrdersPage() {
  const items = await prisma.order.findMany({
    orderBy: { createdAt: "desc" },
    take: 50,
    select: {
      id: true,
      number: true,
      phone: true,
      status: true,
      grandTotal: true,
      needsManualAction: true,
      createdAt: true,
    },
  });
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-bold">{t("admin.orders.title")}</h1>
        <Link href="/admin/orders/manual" className="text-sm text-[var(--color-primary)] underline">
          {t("admin.orders.manual")}
        </Link>
      </div>
      <div className="overflow-x-auto rounded border border-gray-200 bg-white">
        <table className="min-w-full text-sm">
          <thead className="bg-gray-50 text-gray-600">
            <tr>
              <th className="px-3 py-2 text-start">{t("admin.orders.number")}</th>
              <th className="px-3 py-2 text-start">{t("auth.customer.phoneLabel")}</th>
              <th className="px-3 py-2 text-start">{t("admin.orders.status")}</th>
              <th className="px-3 py-2 text-start">{t("inventory.logWhen")}</th>
              <th className="px-3 py-2 text-start">{t("checkout.grandTotal")}</th>
            </tr>
          </thead>
          <tbody>
            {items.map((o) => (
              <tr key={o.id} className="border-t border-gray-100">
                <td className="px-3 py-2">
                  <Link className="text-[var(--color-primary)] underline" href={`/admin/orders/${o.id}`}>
                    {o.number}
                  </Link>
                  {o.needsManualAction ? (
                    <span className="ms-2 text-xs text-amber-700">⚠</span>
                  ) : null}
                </td>
                <td className="px-3 py-2" dir="ltr">
                  {o.phone}
                </td>
                <td className="px-3 py-2">
                  <OrderStatusBadge status={o.status} />
                </td>
                <td className="px-3 py-2">
                  <FaDate value={o.createdAt} withTime />
                </td>
                <td className="px-3 py-2">{formatToman(o.grandTotal)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
