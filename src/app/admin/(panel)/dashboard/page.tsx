import Link from "next/link";
import {
  AlertCircle,
  Banknote,
  CalendarRange,
  Clock,
  PackageMinus,
  TrendingUp,
} from "lucide-react";
import { LocaleDate } from "@/components/ui/fa-date";
import { Card } from "@/components/ui/card";
import { ButtonLink } from "@/components/ui/button";
import { Table, TBody, Td, Th, THead, Tr } from "@/components/ui/table";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { prisma } from "@/server/db/prisma";
import { OrderStatus } from "@prisma/client";
import { getAdminRscI18n } from "@/lib/i18n/admin-server-i18n";
import { getDashboardSnapshot, reportSalesByDay } from "@/server/reports/sales";
import { getAdminLocaleMode } from "@/server/admin/admin-locale-mode";
import { countProductsMissingEn } from "@/server/admin/count-products-missing-en";
import { OrderStatusBadge } from "@/components/admin/order-status-badge";
import { DashboardSalesChart } from "@/components/admin/dashboard/dashboard-sales-chart";
import { KpiStatCard } from "@/components/admin/dashboard/kpi-stat-card";

export default async function AdminDashboardPage() {
  const { locale, st, money: fmtMoney, qty: fmtQty } = await getAdminRscI18n();
  const { bilingual } = await getAdminLocaleMode();
  const weekAgo = new Date(Date.now() - 7 * 86_400_000);

  const [needsManual, pendingPayment, snapshot, salesByDay, manualOrders, missingEnProducts] = await Promise.all([
    prisma.order.count({ where: { needsManualAction: true } }),
    prisma.order.count({ where: { status: OrderStatus.PENDING_PAYMENT } }),
    getDashboardSnapshot(),
    reportSalesByDay(weekAgo, new Date()),
    prisma.order.findMany({
      where: { needsManualAction: true },
      orderBy: { createdAt: "desc" },
      take: 10,
      select: { id: true, number: true, phone: true, manualActionNote: true },
    }),
    bilingual ? countProductsMissingEn() : Promise.resolve(0),
  ]);

  return (
    <div className="space-y-6">
      <AdminPageHeader titleKey="admin.dashboard.title" />

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-6">
        <KpiStatCard
          accent="amber"
          label={st("admin.dashboard.needsManual")}
          value={fmtQty(needsManual)}
          icon={<AlertCircle className="h-5 w-5" aria-hidden />}
        />
        <KpiStatCard
          accent="amber"
          label={st("admin.dashboard.pendingPayment")}
          value={fmtQty(pendingPayment)}
          icon={<Clock className="h-5 w-5" aria-hidden />}
        />
        <KpiStatCard
          label={st("admin.dashboard.salesToday")}
          value={
            <>
              {fmtMoney(snapshot.sales.today, {
                suffix: locale === "fa" ? st("home.toman") : undefined,
              })}
            </>
          }
          icon={<Banknote className="h-5 w-5" aria-hidden />}
          accent="primary"
        />
        <KpiStatCard
          label={st("admin.dashboard.salesWeek")}
          value={fmtMoney(snapshot.sales.week)}
          icon={<TrendingUp className="h-5 w-5" aria-hidden />}
        />
        <KpiStatCard
          label={st("admin.dashboard.salesMonth")}
          value={fmtMoney(snapshot.sales.month)}
          icon={<CalendarRange className="h-5 w-5" aria-hidden />}
        />
        {bilingual ? (
          <Link href="/admin/products?missingEn=1" className="block">
            <KpiStatCard
              accent="amber"
              label={st("admin.localized.dashboardMissingEnProducts")}
              value={fmtQty(missingEnProducts)}
              icon={<PackageMinus className="h-5 w-5" aria-hidden />}
            />
          </Link>
        ) : null}
      </section>

      <section className="grid gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <DashboardSalesChart rows={salesByDay} locale={locale} />
        </div>
        <Card>
          <h2 className="mb-3 text-base font-semibold text-gray-900">
            {st("admin.dashboard.ordersByStatus")}
          </h2>
          <ul className="space-y-2 text-sm">
            {snapshot.ordersByStatus.map((row) => (
              <li key={row.status} className="flex items-center justify-between gap-2">
                <OrderStatusBadge status={row.status} />
                <span className="font-medium text-gray-900">{fmtQty(row.count)}</span>
              </li>
            ))}
          </ul>
        </Card>
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <Card>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-gray-900">{st("admin.dashboard.lowStock")}</h2>
            <ButtonLink href="/admin/inventory?stock=low" variant="ghost" className="min-h-9 text-sm">
              {st("admin.dashboard.viewInventory")}
            </ButtonLink>
          </div>
          <ul className="max-h-52 space-y-2 overflow-y-auto text-sm">
            {snapshot.lowStock.map((v) => (
              <li
                key={v.variantId}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-amber-50/60 px-2 py-1.5"
              >
                <span className="flex items-center gap-2">
                  <PackageMinus className="h-4 w-4 text-amber-700" aria-hidden />
                  <span>
                    {v.productName}{" "}
                    <span className="text-gray-500" dir="ltr">
                      ({v.sku})
                    </span>
                  </span>
                </span>
                <span className="font-medium text-amber-900">{fmtQty(v.available)}</span>
              </li>
            ))}
            {!snapshot.lowStock.length ? (
              <li className="text-gray-500">{st("admin.dashboard.lowStockNone")}</li>
            ) : null}
          </ul>
        </Card>

        <Card>
          <h2 className="mb-3 text-base font-semibold text-gray-900">{st("admin.dashboard.topProducts")}</h2>
          <ul className="space-y-2 text-sm">
            {snapshot.topProducts.map((p) => (
              <li
                key={p.productId ?? p.productName}
                className="flex justify-between gap-2 border-b border-gray-50 pb-2 last:border-0"
              >
                <span className="truncate">{p.productName}</span>
                <span className="shrink-0 text-gray-700">
                  {fmtQty(p.quantity)} · {fmtMoney(p.revenue)}
                </span>
              </li>
            ))}
          </ul>
        </Card>
      </section>

      <Card className="overflow-hidden p-0">
        <div className="border-b border-gray-100 px-4 py-3">
          <h2 className="text-base font-semibold text-gray-900">{st("admin.dashboard.recentOrders")}</h2>
        </div>
        <div className="overflow-x-auto">
          <Table className="rounded-none ring-0 shadow-none">
            <THead>
              <Tr>
                <Th>{st("admin.orders.number")}</Th>
                <Th>{st("auth.customer.phoneLabel")}</Th>
                <Th>{st("admin.orders.status")}</Th>
                <Th>{st("inventory.logWhen")}</Th>
                <Th>{st("checkout.grandTotal")}</Th>
              </Tr>
            </THead>
            <TBody>
              {snapshot.recentOrders.map((o) => (
                <Tr key={o.id}>
                  <Td>
                    <Link
                      href={`/admin/orders/${o.id}`}
                      className="font-medium text-[var(--color-primary)] hover:underline"
                    >
                      {o.number}
                    </Link>
                  </Td>
                  <Td>
                    <span dir="ltr">{o.phone}</span>
                  </Td>
                  <Td>
                    <OrderStatusBadge status={o.status} />
                  </Td>
                  <Td>
                    <LocaleDate value={o.createdAt} withTime />
                  </Td>
                  <Td>{fmtMoney(o.grandTotal)}</Td>
                </Tr>
              ))}
            </TBody>
          </Table>
        </div>
      </Card>

      {manualOrders.length > 0 ? (
        <Card>
          <h2 className="mb-3 text-base font-semibold text-gray-900">{st("admin.dashboard.manualListTitle")}</h2>
          <ul className="space-y-2 text-sm">
            {manualOrders.map((o) => (
              <li key={o.id} className="flex flex-wrap gap-2 rounded-lg bg-amber-50/50 px-3 py-2">
                <Link className="font-medium text-[var(--color-primary)] hover:underline" href={`/admin/orders/${o.id}`}>
                  {o.number}
                </Link>
                <span dir="ltr">{o.phone}</span>
                {o.manualActionNote ? (
                  <span className="text-gray-600">({o.manualActionNote})</span>
                ) : null}
              </li>
            ))}
          </ul>
        </Card>
      ) : null}
    </div>
  );
}
