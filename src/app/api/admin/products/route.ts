import { adminRoute } from "@/lib/api/admin-route";
import { ProductStatus } from "@prisma/client";
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/server/db/prisma";
import { requireStaff } from "@/server/auth/require-staff";
import { createProduct, LocaleSlugConflictError } from "@/server/catalog/products";
import { productEnPayloadSchema } from "@/lib/admin/locale-payload";

const variantSchema = z.object({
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

export const GET = adminRoute(async (req: Request) => {
  const guard = await requireStaff("products.read");
  if (!guard.ok) {
    return guard.response;
  }
  const url = new URL(req.url);
  const q = url.searchParams.get("q")?.trim();
  const items = await prisma.product.findMany({
    where: {
      deletedAt: null,
      ...(q
        ? {
            OR: [
              { name: { contains: q, mode: "insensitive" } },
              { slug: { contains: q, mode: "insensitive" } },
            ],
          }
        : {}),
    },
    orderBy: { updatedAt: "desc" },
    include: {
      brand: { select: { name: true } },
      primaryCategory: { select: { name: true } },
      variants: { where: { deletedAt: null }, select: { id: true, sku: true, price: true, onHand: true } },
      images: { orderBy: { sortOrder: "asc" }, take: 1 },
    },
    take: 200,
  });
  return NextResponse.json({ items });
});

export const POST = adminRoute(async (req: Request) => {
  const guard = await requireStaff("products.write");
  if (!guard.ok) {
    return guard.response;
  }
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
    const item = await createProduct(parsed.data);
    return NextResponse.json({ item }, { status: 201 });
  } catch (e) {
    if (e instanceof LocaleSlugConflictError) {
      return NextResponse.json({ code: e.code }, { status: 409 });
    }
    return NextResponse.json({ code: "catalog_duplicate_slug" }, { status: 409 });
  }
});
