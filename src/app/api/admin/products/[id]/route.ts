import { adminRoute } from "@/lib/api/admin-route";
import { ProductStatus } from "@prisma/client";
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/server/db/prisma";
import { requireStaff } from "@/server/auth/require-staff";
import { LocaleSlugConflictError, softDeleteProduct, updateProduct } from "@/server/catalog/products";
import { productEnPayloadSchema } from "@/lib/admin/locale-payload";

const variantSchema = z.object({
  id: z.string().uuid().optional(),
  sku: z.string().min(1).max(120),
  price: z.number().int().min(0),
  salePrice: z.number().int().min(0).nullable().optional(),
  saleStartsAt: z.string().nullable().optional(),
  saleEndsAt: z.string().nullable().optional(),
  onHand: z.number().int().min(0),
  isActive: z.boolean().optional(),
});

const schema = z.object({
  name: z.string().min(1).max(300),
  slug: z.string().min(1).max(200).optional(),
  primaryCategoryId: z.string().uuid(),
  brandId: z.string().uuid().nullable().optional(),
  status: z.nativeEnum(ProductStatus),
  scheduledAt: z.string().nullable().optional(),
  shortDescription: z.string().max(2000).optional(),
  description: z.string().max(20000).optional(),
  seoTitle: z.string().max(500).optional().nullable(),
  seoDescription: z.string().max(1000).optional().nullable(),
  en: productEnPayloadSchema,
  variants: z.array(variantSchema).min(1),
});

type Params = { params: Promise<{ id: string }> };

export const GET = adminRoute(async (_req: Request, { params }: Params) => {
  const guard = await requireStaff("products.read");
  if (!guard.ok) {
    return guard.response;
  }
  const id = (await params).id;
  const item = await prisma.product.findFirst({
    where: { id, deletedAt: null },
    include: {
      brand: true,
      primaryCategory: true,
      variants: { where: { deletedAt: null }, orderBy: { sortOrder: "asc" } },
      images: { orderBy: { sortOrder: "asc" }, include: { translations: true } },
      translations: true,
    },
  });
  if (!item) {
    return NextResponse.json({ code: "catalog_not_found" }, { status: 404 });
  }
  return NextResponse.json({ item });
});

export const PUT = adminRoute(async (req: Request, { params }: Params) => {
  const guard = await requireStaff("products.write");
  if (!guard.ok) {
    return guard.response;
  }
  const id = (await params).id;
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ code: "validation_invalid_body" }, { status: 400 });
  }
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ code: "validation_invalid_input" }, { status: 400 });
  }
  try {
    const item = await updateProduct(id, parsed.data, guard.staff.id);
    if (!item) {
      return NextResponse.json({ code: "catalog_not_found" }, { status: 404 });
    }
    return NextResponse.json({ item });
  } catch (e) {
    if (e instanceof LocaleSlugConflictError) {
      return NextResponse.json({ code: e.code }, { status: 409 });
    }
    return NextResponse.json({ code: "catalog_duplicate_slug" }, { status: 409 });
  }
});

export const DELETE = adminRoute(async (_req: Request, { params }: Params) => {
  const guard = await requireStaff("products.delete");
  if (!guard.ok) {
    return guard.response;
  }
  const id = (await params).id;
  const ok = await softDeleteProduct(id);
  if (!ok) {
    return NextResponse.json({ code: "catalog_not_found" }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
});
