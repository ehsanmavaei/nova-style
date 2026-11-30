import type { ShopLocale } from "@prisma/client";
import type { Db } from "@/server/content/sync-fa";

export class LocaleSlugConflictError extends Error {
  readonly code = "catalog_duplicate_slug" as const;
}

export async function assertProductLocaleSlugUnique(
  db: Db,
  locale: ShopLocale,
  slug: string | null | undefined,
  excludeProductId?: string,
): Promise<void> {
  const s = slug?.trim();
  if (!s) return;
  const clash = await db.productTranslation.findFirst({
    where: {
      locale,
      slug: s,
      ...(excludeProductId ? { productId: { not: excludeProductId } } : {}),
    },
    select: { id: true },
  });
  if (clash) throw new LocaleSlugConflictError();
}

export async function assertCategoryLocaleSlugUnique(
  db: Db,
  locale: ShopLocale,
  slug: string | null | undefined,
  excludeCategoryId?: string,
): Promise<void> {
  const s = slug?.trim();
  if (!s) return;
  const clash = await db.categoryTranslation.findFirst({
    where: {
      locale,
      slug: s,
      ...(excludeCategoryId ? { categoryId: { not: excludeCategoryId } } : {}),
    },
    select: { id: true },
  });
  if (clash) throw new LocaleSlugConflictError();
}

export async function assertBrandLocaleSlugUnique(
  db: Db,
  locale: ShopLocale,
  slug: string | null | undefined,
  excludeBrandId?: string,
): Promise<void> {
  const s = slug?.trim();
  if (!s) return;
  const clash = await db.brandTranslation.findFirst({
    where: {
      locale,
      slug: s,
      ...(excludeBrandId ? { brandId: { not: excludeBrandId } } : {}),
    },
    select: { id: true },
  });
  if (clash) throw new LocaleSlugConflictError();
}

export async function assertPageLocaleSlugUnique(
  db: Db,
  locale: ShopLocale,
  slug: string | null | undefined,
  excludePageId?: string,
): Promise<void> {
  const s = slug?.trim();
  if (!s) return;
  const clash = await db.pageTranslation.findFirst({
    where: {
      locale,
      slug: s,
      ...(excludePageId ? { pageId: { not: excludePageId } } : {}),
    },
    select: { id: true },
  });
  if (clash) throw new LocaleSlugConflictError();
}