import { adminRoute } from "@/lib/api/admin-route";
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/server/db/prisma";
import { requireStaff } from "@/server/auth/require-staff";
import { isAllowedCategoryIconName } from "@/lib/catalog/category-icons";
import { slugifyPersian } from "@/lib/catalog/slug";
import { assertCanEnableHomeCard } from "@/server/catalog/category-home-cards";
import { revalidateCategoryStorefront } from "@/server/cache/invalidate-categories";
import { categoryEnPayloadSchema } from "@/lib/admin/locale-payload";
import { assertCategoryLocaleSlugUnique, LocaleSlugConflictError } from "@/server/content/locale-slug-conflict";
import { syncCategoryEnTranslation } from "@/server/content/sync-en";
import { allowsSecondaryLocaleSync, syncCategoryPrimaryFromBase } from "@/server/content/sync-primary-locale";
import { getLocaleMode } from "@/server/settings/locale-mode";

const schema = z.object({
  name: z.string().min(1).max(200),
  slug: z.string().min(1).max(200).optional(),
  parentId: z.string().uuid().nullable().optional(),
  description: z.string().max(5000).optional(),
  seoTitle: z.string().max(500).optional().nullable(),
  seoDescription: z.string().max(1000).optional().nullable(),
  sortOrder: z.number().int().optional(),
  isActive: z.boolean().optional(),
  iconName: z
    .string()
    .max(64)
    .nullable()
    .optional()
    .refine((v) => v == null || v === "" || isAllowedCategoryIconName(v), {
      message: "icon",
    }),
  showInHomeStripWhenEmpty: z.boolean().optional(),
  showInHomeCards: z.boolean().optional(),
  en: categoryEnPayloadSchema,
});

type Params = { params: Promise<{ id: string }> };

export const GET = adminRoute(async (_req: Request, { params }: Params) => {
  const guard = await requireStaff("products.read");
  if (!guard.ok) {
    return guard.response;
  }
  const id = (await params).id;
  const item = await prisma.category.findFirst({
    where: { id, deletedAt: null },
    include: { translations: true },
  });
  if (!item) {
    return NextResponse.json({ code: "catalog_not_found" }, { status: 404 });
  }
  return NextResponse.json({ item });
});

export const PUT = adminRoute(async (req: Request, { params }: Params) => {
  const guard = await requireStaff("categories.write");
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
  if (parsed.data.parentId === id) {
    return NextResponse.json({ code: "catalog_invalid_parent" }, { status: 400 });
  }
  const slug = parsed.data.slug?.trim() || slugifyPersian(parsed.data.name);
  if (parsed.data.showInHomeCards === true) {
    const limit = await assertCanEnableHomeCard(true, id);
    if (!limit.ok) {
      return NextResponse.json({ error: limit.error }, { status: 400 });
    }
  }
  const iconRaw = parsed.data.iconName;
  const iconName =
    iconRaw === undefined
      ? undefined
      : !iconRaw || !isAllowedCategoryIconName(iconRaw.trim())
        ? null
        : iconRaw.trim();
  try {
    const localeMode = await getLocaleMode();
    const row = await prisma.$transaction(async (tx) => {
      const updated = await tx.category.update({
        where: { id },
        data: {
          name: parsed.data.name.trim(),
          slug,
          parentId: parsed.data.parentId ?? null,
          description: parsed.data.description?.trim() || null,
          seoTitle: parsed.data.seoTitle?.trim() || null,
          seoDescription: parsed.data.seoDescription?.trim() || null,
          sortOrder: parsed.data.sortOrder,
          isActive: parsed.data.isActive,
          ...(iconName !== undefined ? { iconName } : {}),
          ...(parsed.data.showInHomeStripWhenEmpty !== undefined
            ? { showInHomeStripWhenEmpty: parsed.data.showInHomeStripWhenEmpty }
            : {}),
          ...(parsed.data.showInHomeCards !== undefined
            ? { showInHomeCards: parsed.data.showInHomeCards }
            : {}),
          deletedAt: null,
        },
      });
      await syncCategoryPrimaryFromBase(tx, localeMode, {
        id: updated.id,
        name: updated.name,
        description: updated.description,
        seoTitle: updated.seoTitle,
        seoDescription: updated.seoDescription,
        slug: updated.slug,
      });
      if (allowsSecondaryLocaleSync(localeMode) && parsed.data.en !== undefined) {
        await assertCategoryLocaleSlugUnique(tx, "en", parsed.data.en?.slug, updated.id);
        await syncCategoryEnTranslation(tx, updated.id, parsed.data.en);
      }
      return updated;
    });
    revalidateCategoryStorefront();
    return NextResponse.json({ item: row });
  } catch (e) {
    if (e instanceof LocaleSlugConflictError) {
      return NextResponse.json({ code: e.code }, { status: 409 });
    }
    return NextResponse.json({ code: "catalog_not_found" }, { status: 404 });
  }
});

export const DELETE = adminRoute(async (_req: Request, { params }: Params) => {
  const guard = await requireStaff("categories.write");
  if (!guard.ok) {
    return guard.response;
  }
  const id = (await params).id;
  const exists = await prisma.category.findFirst({ where: { id, deletedAt: null } });
  if (!exists) {
    return NextResponse.json({ code: "catalog_not_found" }, { status: 404 });
  }
  await prisma.category.update({ where: { id }, data: { deletedAt: new Date(), isActive: false } });
  revalidateCategoryStorefront();
  return NextResponse.json({ ok: true });
});
