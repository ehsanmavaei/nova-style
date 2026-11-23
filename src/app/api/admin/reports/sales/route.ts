import { adminRoute } from "@/lib/api/admin-route";
import { NextResponse } from "next/server";
import { requireStaff } from "@/server/auth/require-staff";
import { parseReportRange, runSalesReport, type ReportType } from "@/server/reports/sales";
import { t } from "@/lib/i18n";

const TYPES = new Set<ReportType>([
  "by_day",
  "by_month",
  "by_product",
  "by_category",
  "by_coupon",
  "by_customer",
  "stock_valuation",
]);

function parseType(v: string | null): ReportType | null {
  if (!v || !TYPES.has(v as ReportType)) {
    return null;
  }
  return v as ReportType;
}

export const GET = adminRoute(async (req: Request) => {
  const guard = await requireStaff("reports.read");
  if (!guard.ok) return guard.response;
  const url = new URL(req.url);
  const type = parseType(url.searchParams.get("type"));
  if (!type) {
    return NextResponse.json({ error: t("validation.invalidInput") }, { status: 400 });
  }
  try {
    const { from, to } = parseReportRange(
      url.searchParams.get("from"),
      url.searchParams.get("to"),
    );
    const rows = await runSalesReport(type, from, to);
    return NextResponse.json({ type, from: from.toISOString(), to: to.toISOString(), rows });
  } catch (e) {
    if (e instanceof Error && e.message === "invalid_range") {
      return NextResponse.json({ error: t("validation.invalidInput") }, { status: 400 });
    }
    return NextResponse.json({ error: t("errors.generic") }, { status: 500 });
  }
});
