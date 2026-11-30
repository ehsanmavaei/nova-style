import { adminRoute } from "@/lib/api/admin-route";
import { NextResponse } from "next/server";
import { z } from "zod";
import { requireStaff } from "@/server/auth/require-staff";
import { productSpecEnPayloadSchema } from "@/lib/admin/locale-payload";
import { createProductSpec, listProductSpecs } from "@/server/catalog/product-specs";

const writeSchema = z.object({
  name: z.string().min(1).max(200),
  value: z.string().min(1).max(500),
  sortOrder: z.number().int().optional(),
  en: productSpecEnPayloadSchema,
});

type Params = { params: Promise<{ id: string }> };

export const GET = adminRoute(async (_req: Request, { params }: Params) => {
  const guard = await requireStaff("products.read");
  if (!guard.ok) return guard.response;
  const productId = (await params).id;
  const items = await listProductSpecs(productId);
  return NextResponse.json({ items });
});

export const POST = adminRoute(async (req: Request, { params }: Params) => {
  const guard = await requireStaff("products.write");
  if (!guard.ok) return guard.response;
  const productId = (await params).id;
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
  const item = await createProductSpec(productId, parsed.data);
  return NextResponse.json({ item }, { status: 201 });
});