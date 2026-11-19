import { Card } from "@/components/ui/card";
import { formatFaChartDayLabel, formatFaDateKey } from "@/lib/date/format-fa";
import { formatToman } from "@/lib/money/format-price";
import { formatCount } from "@/lib/money/format-count";
import { t } from "@/lib/i18n";

type DayRow = { day: string; total: number; count: number };

export function DashboardSalesChart({ rows }: { rows: DayRow[] }) {
  const max = Math.max(...rows.map((r) => r.total), 1);

  return (
    <Card className="h-full">
      <h2 className="mb-4 text-base font-semibold text-gray-900">{t("admin.dashboard.chartTitle")}</h2>
      {rows.length === 0 ? (
        <p className="text-sm text-gray-500">{t("admin.dashboard.chartEmpty")}</p>
      ) : (
        <div className="flex h-44 items-end gap-1.5 sm:gap-2" role="img" aria-label={t("admin.dashboard.chartTitle")}>
          {rows.map((row) => {
            const heightPct = Math.max(8, Math.round((row.total / max) * 100));
            const dayLabel = formatFaChartDayLabel(row.day);
            return (
              <div key={row.day} className="flex min-w-0 flex-1 flex-col items-center gap-1">
                <span
                  className="w-full max-w-[2.5rem] rounded-t-lg bg-[var(--color-primary)]/85 transition hover:bg-[var(--color-primary)]"
                  style={{ height: `${heightPct}%` }}
                  title={`${formatFaDateKey(row.day)} — ${formatToman(row.total)} (${formatCount(row.count)} ${t("admin.dashboard.chartOrders")})`}
                />
                <span className="truncate text-[10px] text-gray-500 sm:text-xs">
                  {dayLabel}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </Card>
  );
}
