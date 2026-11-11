import Link from "next/link";
import { Card } from "@/components/ui/card";
import { prisma } from "@/server/db/prisma";
import { OrderStatus } from "@prisma/client";
import { t } from "@/lib/i18n";
import { getDashboardSnapshot } from "@/server/reports/sales";
import { formatToman } from "@/lib/money/format-price";

export default async function AdminDashboardPage() {
  const [needsManual, pendingPayment, snapshot] = await Promise.all([
    prisma.order.count({ where: { needsManualAction: true } }),
    prisma.order.count({ where: { status: OrderStatus.PENDING_PAYMENT } }),
    getDashboardSnapshot(),
  ]);
  const manualOrders = await prisma.order.findMany({
    where: { needsManualAction: true },
    orderBy: { createdAt: "desc" },
    take: 10,
    select: { id: true, number: true, phone: true, manualActionNote: true },
  });
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-gray-900">{t("admin.dashboard.title")}</h1>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <Card>
          <p className="text-sm text-gray-600">{t("admin.dashboard.needsManual")}</p>
          <p className="text-2xl font-bold text-amber-700">{needsManual}</p>
        </Card>
        <Card>
          <p className="text-sm text-gray-600">{t("admin.dashboard.pendingPayment")}</p>
          <p className="text-2xl font-bold">{pendingPayment}</p>
        </Card>
        <Card>
          <p className="text-sm text-gray-600">{t("admin.dashboard.salesToday")}</p>
          <p className="text-2xl font-bold">{formatToman(snapshot.sales.today)}</p>
        </Card>
        <Card>
          <p className="text-sm text-gray-600">{t("admin.dashboard.salesWeek")}</p>
          <p className="text-2xl font-bold">{formatToman(snapshot.sales.week)}</p>
        </Card>
        <Card>
          <p className="text-sm text-gray-600">{t("admin.dashboard.salesMonth")}</p>
          <p className="text-2xl font-bold">{formatToman(snapshot.sales.month)}</p>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <h2 className="mb-2 font-semibold">{t("admin.dashboard.ordersByStatus")}</h2>
          <ul className="space-y-1 text-sm">
            {snapshot.ordersByStatus.map((row) => (
              <li key={row.status} className="flex justify-between gap-2">
                <span>{row.status}</span>
                <span className="font-medium">{row.count}</span>
              </li>
            ))}
          </ul>
        </Card>
        <Card>
          <h2 className="mb-2 font-semibold">{t("admin.dashboard.lowStock")}</h2>
          <ul className="max-h-48 space-y-1 overflow-y-auto text-sm">
            {snapshot.lowStock.map((v) => (
              <li key={v.variantId}>
                {v.productName} ({v.sku}) — {v.available}
              </li>
            ))}
            {!snapshot.lowStock.length ? (
              <li className="text-gray-500">{t("admin.dashboard.lowStockNone")}</li>
            ) : null}
          </ul>
        </Card>
      </div>

      <Card>
        <h2 className="mb-2 font-semibold">{t("admin.dashboard.topProducts")}</h2>
        <ul className="space-y-1 text-sm">
          {snapshot.topProducts.map((p) => (
            <li key={p.productId ?? p.productName} className="flex justify-between gap-2">
              <span>{p.productName}</span>
              <span>
                {p.quantity} · {formatToman(p.revenue)}
              </span>
            </li>
          ))}
        </ul>
      </Card>

      <Card>
        <h2 className="mb-2 font-semibold">{t("admin.dashboard.recentOrders")}</h2>
        <ul className="space-y-2 text-sm">
          {snapshot.recentOrders.map((o) => (
            <li key={o.id} className="flex flex-wrap justify-between gap-2">
              <Link className="text-[var(--color-primary)] underline" href={`/admin/orders/${o.id}`}>
                {o.number}
              </Link>
              <span>
                {o.status} · {formatToman(o.grandTotal)}
              </span>
            </li>
          ))}
        </ul>
      </Card>

      {manualOrders.length > 0 && (
        <Card>
          <h2 className="mb-2 font-semibold">{t("admin.dashboard.manualListTitle")}</h2>
          <ul className="space-y-2 text-sm">
            {manualOrders.map((o) => (
              <li key={o.id}>
                <Link className="text-[var(--color-primary)] underline" href={`/admin/orders/${o.id}`}>
                  {o.number}
                </Link>{" "}
                — {o.phone} {o.manualActionNote ? `(${o.manualActionNote})` : null}
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}
