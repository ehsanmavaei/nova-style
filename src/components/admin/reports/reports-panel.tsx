"use client";
import { useShopI18n } from "@/hooks/use-shop-i18n";

import { useCallback, useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { StaleWhileLoading } from "@/components/ui/stale-while-loading";
import { Input } from "@/components/ui/input";
import { formatChartDayLabel, formatDate, formatMoney, formatReportMonthKey } from "@/lib/i18n/format";
import { adminErrorText } from "@/lib/permissions/permission-labels";

const REPORT_TYPES = [
  { key: "by_day", labelKey: "admin.reports.types.byDay" },
  { key: "by_month", labelKey: "admin.reports.types.byMonth" },
  { key: "by_product", labelKey: "admin.reports.types.byProduct" },
  { key: "by_category", labelKey: "admin.reports.types.byCategory" },
  { key: "by_coupon", labelKey: "admin.reports.types.byCoupon" },
  { key: "by_customer", labelKey: "admin.reports.types.byCustomer" },
  { key: "stock_valuation", labelKey: "admin.reports.types.stockValuation" },
] as const;

type ReportType = (typeof REPORT_TYPES)[number]["key"];

function defaultFrom(): string {
  const d = new Date(Date.now() - 30 * 86_400_000);
  return d.toISOString().slice(0, 10);
}

function defaultTo(): string {
  return new Date().toISOString().slice(0, 10);
}

export function ReportsPanel() {
  const { t, locale, money } = useShopI18n();

  const [type, setType] = useState<ReportType>("by_day");
  const [from, setFrom] = useState(defaultFrom);
  const [to, setTo] = useState(defaultTo);
  const [rows, setRows] = useState<Record<string, unknown>[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const qs = new URLSearchParams({ type, from, to });
      const res = await fetch(`/api/admin/reports/sales?${qs}`);
      const data = await res.json();
      if (!res.ok) {
        setError(adminErrorText(data, t("errors.generic")));
        setRows([]);
        return;
      }
      setRows(data.rows ?? []);
    } catch {
      setError(t("errors.generic"));
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, [type, from, to]);

  useEffect(() => {
    void load();
  }, [load]);

  const exportHref = `/api/admin/reports/export?${new URLSearchParams({ type, from, to })}`;

  const headers = rows.length ? Object.keys(rows[0]!) : [];

  function formatCell(key: string, value: unknown): string {
    if (value == null) return "—";
    if (key === "day" && typeof value === "string") return formatChartDayLabel(value, locale);
    if (key === "month" && typeof value === "string") return formatReportMonthKey(value, locale);
    if (key === "dayFa" || key === "monthFa") return String(value);
    if (typeof value === "boolean") return value ? t("admin.reports.yes") : t("admin.reports.no");
    if (
      typeof value === "number" &&
      (key.includes("total") || key.includes("revenue") || key.includes("valuation") || key === "unitPrice")
    ) {
      return formatMoney(value, locale);
    }
    if (
      typeof value === "string" &&
      (key === "createdAt" || key === "paidAt" || key.endsWith("At")) &&
      !Number.isNaN(Date.parse(value))
    ) {
      return formatDate(value, locale, { withTime: true });
    }
    return String(value);
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 md:flex-row md:flex-wrap md:items-end">
        <label className="flex min-w-[10rem] flex-1 flex-col gap-1 text-sm">
          <span>{t("admin.reports.reportType")}</span>
          <select
            className="rounded-md border border-gray-200 bg-white px-3 py-2 text-sm"
            value={type}
            onChange={(e) => setType(e.target.value as ReportType)}
          >
            {REPORT_TYPES.map((r) => (
              <option key={r.key} value={r.key}>
                {t(r.labelKey)}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-1 flex-col gap-1 text-sm">
          <span>{t("admin.reports.from")}</span>
          <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
        </label>
        <label className="flex flex-1 flex-col gap-1 text-sm">
          <span>{t("admin.reports.to")}</span>
          <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} />
        </label>
        <div className="flex flex-wrap gap-2">
          <Button type="button" onClick={() => void load()} loading={loading}>
            {t("admin.reports.refresh")}
          </Button>
          <a
            href={exportHref}
            className="inline-flex items-center justify-center rounded-md border border-gray-200 bg-white px-4 py-2 text-sm font-medium text-gray-900 hover:bg-gray-50"
          >
            {t("admin.reports.exportCsv")}
          </a>
        </div>
      </div>
      {error ? <p className="text-sm text-red-600">{error}</p> : null}
      <StaleWhileLoading loading={loading}>
      <div className="overflow-x-auto rounded border border-gray-200 bg-white">
        <table className="min-w-full text-start text-sm">
          <thead className="bg-gray-50 text-gray-600">
            <tr>
              {headers.map((h) => (
                <th key={h} className="px-3 py-2 font-medium">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, i) => (
              <tr key={i} className="border-t border-gray-100">
                {headers.map((h) => (
                  <td key={h} className="px-3 py-2 whitespace-nowrap">
                    {formatCell(h, row[h])}
                  </td>
                ))}
              </tr>
            ))}
            {!rows.length && !loading ? (
              <tr>
                <td colSpan={headers.length || 1} className="px-3 py-6 text-center text-gray-500">
                  {t("admin.reports.empty")}
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
      </StaleWhileLoading>
    </div>
  );
}
