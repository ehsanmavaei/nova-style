"use client";

import { Card } from "@/components/ui/card";
import type { ShopLocale } from "@/i18n/config";
import { formatChartDayLabel, formatMoney, formatQuantity } from "@/lib/i18n/format";
import { formatDate } from "@/lib/i18n/format";
import { useShopI18n } from "@/hooks/use-shop-i18n";

type DayRow = { day: string; total: number; count: number };

export function DashboardSalesChart({ rows, locale }: { rows: DayRow[]; locale: ShopLocale }) {
  const { t } = useShopI18n();
  const max = Math.max(...rows.map((r) => r.total), 1);
  const chartTitle = t("admin.dashboard.chartTitle");

  return (
    <Card className="h-full">
      <h2 className="mb-4 text-base font-semibold text-gray-900">{chartTitle}</h2>
      {rows.length === 0 ? (
        <p className="text-sm text-gray-500">{t("admin.dashboard.chartEmpty")}</p>
      ) : (
        <div className="flex h-44 items-end gap-1.5 sm:gap-2" role="img" aria-label={chartTitle}>
          {rows.map((row) => {
            const heightPct = Math.max(8, Math.round((row.total / max) * 100));
            const dayLabel = formatChartDayLabel(row.day, locale);
            const title = `${formatDate(row.day, locale)} — ${formatMoney(row.total, locale)} (${formatQuantity(row.count, locale)} ${t("admin.dashboard.chartOrders")})`;
            return (
              <div key={row.day} className="flex min-w-0 flex-1 flex-col items-center gap-1">
                <span
                  className="w-full max-w-[2.5rem] rounded-t-lg bg-[var(--color-primary)]/85 transition hover:bg-[var(--color-primary)]"
                  style={{ height: `${heightPct}%` }}
                  title={title}
                />
                <span className="truncate text-[10px] text-gray-500 sm:text-xs">{dayLabel}</span>
              </div>
            );
          })}
        </div>
      )}
    </Card>
  );
}