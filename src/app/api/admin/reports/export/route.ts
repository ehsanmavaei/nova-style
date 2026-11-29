import { adminRoute } from "@/lib/api/admin-route";
import { NextResponse } from "next/server";
import { requireStaff } from "@/server/auth/require-staff";
import {
  parseReportRange,
  reportRowsToCsv,
  runSalesReport,
  type ReportType,
} from "@/server/reports/sales";
import { getActiveLocale } from "@/lib/i18n";

const TYPES = new Set<ReportType>([
  "by_day",
  "by_month",
  "by_product",
  "by_category",
  "by_coupon",
  "by_customer",
  "stock_valuation",
]);

export const GET = adminRoute(async (req: Request) => {
  const guard = await requireStaff("reports.read");
  if (!guard.ok) return guard.response;
  const url = new URL(req.url);
  const type = url.searchParams.get("type");
  if (!type || !TYPES.has(type as ReportType)) {
    return NextResponse.json({ code: "validation_invalid_input" }, { status: 400 });
  }
  const reportType = type as ReportType;
  try {
    const { from, to } = parseReportRange(
      url.searchParams.get("from"),
      url.searchParams.get("to"),
    );
    const rows = await runSalesReport(reportType, from, to);
    const csv = reportRowsToCsv(reportType, rows, getActiveLocale());
    return new NextResponse(`\uFEFF${csv}`, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="report-${reportType}.csv"`,
      },
    });
  } catch (e) {
    if (e instanceof Error && e.message === "invalid_range") {
      return NextResponse.json({ code: "validation_invalid_input" }, { status: 400 });
    }
    return NextResponse.json({ code: "generic" }, { status: 500 });
  }
});
