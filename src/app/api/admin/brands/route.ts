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

export const GET = adminRoute(async () => {
  const guard = await requireStaff("products.read");
  if (!guard.ok) {
    return guard.response;
  }
  const items = await prisma.brand.findMany({
    where: { deletedAt: null },
    orderBy: { name: "asc" },
  });
  return NextResponse.json({ items });
});

export const POST = adminRoute(async (req: Request) => {
  const guard = await requireStaff("brands.write");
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
  const slug = parsed.data.slug?.trim() || slugifyPersian(parsed.data.name);
  try {
    const localeMode = await getLocaleMode();
    const item = await prisma.$transaction(async (tx) => {
      const created = await tx.brand.create({
        data: {
          name: parsed.data.name.trim(),
          slug,
          description: parsed.data.description?.trim() || null,
          seoTitle: parsed.data.seoTitle?.trim() || null,
          seoDescription: parsed.data.seoDescription?.trim() || null,
          isActive: parsed.data.isActive ?? true,
        },
      });
      await syncBrandPrimaryFromBase(tx, localeMode, {
        id: created.id,
        name: created.name,
        description: created.description,
        seoTitle: created.seoTitle,
        seoDescription: created.seoDescription,
        slug: created.slug,
      });
      if (allowsSecondaryLocaleSync(localeMode) && parsed.data.en !== undefined) {
        await assertBrandLocaleSlugUnique(tx, "en", parsed.data.en?.slug, created.id);
        await syncBrandEnTranslation(tx, created.id, parsed.data.en);
      }
      return created;
    });
    return NextResponse.json({ item }, { status: 201 });
  } catch (e) {
    if (e instanceof LocaleSlugConflictError) {
      return NextResponse.json({ code: e.code }, { status: 409 });
    }
    return NextResponse.json({ code: "catalog_duplicate_slug" }, { status: 409 });
  }
});
