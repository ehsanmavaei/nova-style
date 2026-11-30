import { adminRoute } from "@/lib/api/admin-route";
import { NextResponse } from "next/server";
import { z } from "zod";
import { requireStaff } from "@/server/auth/require-staff";
import { productSpecEnPayloadSchema } from "@/lib/admin/locale-payload";
import { deleteProductSpec, updateProductSpec } from "@/server/catalog/product-specs";

const writeSchema = z.object({
  name: z.string().min(1).max(200),
  value: z.string().min(1).max(500),
  sortOrder: z.number().int().optional(),
  en: productSpecEnPayloadSchema,
});

type Params = { params: Promise<{ id: string; specId: string }> };

export const PUT = adminRoute(async (req: Request, { params }: Params) => {
  const guard = await requireStaff("products.write");
  if (!guard.ok) return guard.response;
  const { id: productId, specId } = await params;
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ code: "validation_invalid_body" }, { status: 400 });
  }
  const parsed = writeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ code: "validation_invalid_input" }, { status: 400 });
  }
  const ok = await updateProductSpec(productId, specId, parsed.data);
  if (!ok) {
    return NextResponse.json({ code: "catalog_not_found" }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
});

export const DELETE = adminRoute(async (_req: Request, { params }: Params) => {
  const guard = await requireStaff("products.write");
  if (!guard.ok) return guard.response;
  const { id: productId, specId } = await params;
  const ok = await deleteProductSpec(productId, specId);
  if (!ok) {
    return NextResponse.json({ code: "catalog_not_found" }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
});