import { adminRoute } from "@/lib/api/admin-route";
import { NextResponse } from "next/server";
import { requireStaff } from "@/server/auth/require-staff";
import { duplicateProduct } from "@/server/catalog/products";
import { t } from "@/lib/i18n";

type Params = { params: Promise<{ id: string }> };

export const POST = adminRoute(async (_req: Request, { params }: Params) => {
  const guard = await requireStaff("products.write");
  if (!guard.ok) {
    return guard.response;
  }
  const id = (await params).id;
  const item = await duplicateProduct(id);
  if (!item) {
    return NextResponse.json({ error: t("catalog.errors.notFound") }, { status: 404 });
  }
  return NextResponse.json({ item }, { status: 201 });
});
