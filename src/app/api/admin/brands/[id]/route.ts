import { adminRoute } from "@/lib/api/admin-route";
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/server/db/prisma";
import { requireStaff } from "@/server/auth/require-staff";
import { slugifyPersian } from "@/lib/catalog/slug";
import { brandEnPayloadSchema } from "@/lib/admin/locale-payload";
import { assertBrandLocaleSlugUnique, LocaleSlugConflictError } from "@/server/content/locale-slug-conflict";
import { syncBrandEnTranslation } from "@/server/content/sync-en";
import { allowsSecondaryLocaleSync, syncBrandPrimaryFromBase } from "@/server/content/sync-primary-locale";
import { getLocaleMode } from "@/server/settings/locale-mode";

const schema = z.object({
  name: z.string().min(1).max(200),
  slug: z.string().min(1).max(200).optional(),
  description: z.string().max(5000).optional(),
  seoTitle: z.string().max(500).optional().nullable(),
  seoDescription: z.string().max(1000).optional().nullable(),
  isActive: z.boolean().optional(),
  en: brandEnPayloadSchema,
});

type Params = { params: Promise<{ id: string }> };

export const GET = adminRoute(async (_req: Request, { params }: Params) => {
  const guard = await requireStaff("products.read");
  if (!guard.ok) {
    return guard.response;
  }
  const id = (await params).id;
  const item = await prisma.brand.findFirst({
    where: { id, deletedAt: null },
    include: { translations: true },
  });
  if (!item) {
    return NextResponse.json({ code: "catalog_not_found" }, { status: 404 });
  }
  return NextResponse.json({ item });
});

export const PUT = adminRoute(async (req: Request, { params }: Params) => {
  const guard = await requireStaff("brands.write");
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
  const slug = parsed.data.slug?.trim() || slugifyPersian(parsed.data.name);
  try {
    const localeMode = await getLocaleMode();
    const item = await prisma.$transaction(async (tx) => {
      const updated = await tx.brand.update({
        where: { id },
        data: {
          name: parsed.data.name.trim(),
          slug,
          description: parsed.data.description?.trim() || null,
          seoTitle: parsed.data.seoTitle?.trim() || null,
          seoDescription: parsed.data.seoDescription?.trim() || null,
          isActive: parsed.data.isActive,
          deletedAt: null,
        },
      });
      await syncBrandPrimaryFromBase(tx, localeMode, {
        id: updated.id,
        name: updated.name,
        description: updated.description,
        seoTitle: updated.seoTitle,
        seoDescription: updated.seoDescription,
        slug: updated.slug,
      });
      if (allowsSecondaryLocaleSync(localeMode) && parsed.data.en !== undefined) {
        await assertBrandLocaleSlugUnique(tx, "en", parsed.data.en?.slug, updated.id);
        await syncBrandEnTranslation(tx, updated.id, parsed.data.en);
      }
      return updated;
    });
    return NextResponse.json({ item });
  } catch (e) {
    if (e instanceof LocaleSlugConflictError) {
      return NextResponse.json({ code: e.code }, { status: 409 });
    }
    return NextResponse.json({ code: "catalog_not_found" }, { status: 404 });
  }
});

export const DELETE = adminRoute(async (_req: Request, { params }: Params) => {
  const guard = await requireStaff("brands.write");
  if (!guard.ok) {
    return guard.response;
  }
  const id = (await params).id;
  const exists = await prisma.brand.findFirst({ where: { id, deletedAt: null } });
  if (!exists) {
    return NextResponse.json({ code: "catalog_not_found" }, { status: 404 });
  }
  await prisma.brand.update({ where: { id }, data: { deletedAt: new Date(), isActive: false } });
  return NextResponse.json({ ok: true });
});
