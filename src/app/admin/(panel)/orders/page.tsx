import Link from "next/link";
import { LocaleDate } from "@/components/ui/locale-date";
import { OrderStatusBadge } from "@/components/admin/order-status-badge";
import { prisma } from "@/server/db/prisma";
import { money } from "@/lib/i18n/display";
import { t } from "@/lib/i18n";
import { getAdminRscI18n } from "@/lib/i18n/admin-server-i18n";

export default async function AdminOrdersPage() {
  const { st, locale, money, qty, date } = await getAdminRscI18n();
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
        <h1 className="text-2xl font-bold">{st("admin.orders.title")}</h1>
        <Link href="/admin/orders/manual" className="text-sm text-[var(--color-primary)] underline">
          {st("admin.orders.manual")}
        </Link>
      </div>
      <div className="overflow-x-auto rounded border border-gray-200 bg-white">
        <table className="min-w-full text-sm">
          <thead className="bg-gray-50 text-gray-600">
            <tr>
              <th className="px-3 py-2 text-start">{st("admin.orders.number")}</th>
              <th className="px-3 py-2 text-start">{st("auth.customer.phoneLabel")}</th>
              <th className="px-3 py-2 text-start">{st("admin.orders.status")}</th>
              <th className="px-3 py-2 text-start">{st("inventory.logWhen")}</th>
              <th className="px-3 py-2 text-start">{st("checkout.grandTotal")}</th>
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
                  <LocaleDate value={o.createdAt} withTime />
                </td>
                <td className="px-3 py-2">{money(o.grandTotal)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
