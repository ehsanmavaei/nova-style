import { adminRoute } from "@/lib/api/admin-route";
import { NextResponse } from "next/server";
import { requireStaff } from "@/server/auth/require-staff";
import { buildProductsMissingEnCsv } from "@/server/catalog/csv/export";
import { getAdminLocaleMode } from "@/server/admin/admin-locale-mode";

export const GET = adminRoute(async () => {
  const guard = await requireStaff("products.read");
  if (!guard.ok) {
    return guard.response;
  }
  const { bilingual } = await getAdminLocaleMode();
  if (!bilingual) {
    return NextResponse.json({ code: "not_found" }, { status: 404 });
  }
  const csv = await buildProductsMissingEnCsv();
  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="products-missing-en.csv"',
    },
  });
});