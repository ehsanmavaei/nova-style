import "server-only";

import type { ShopLocale } from "@/i18n/config";
import { ProductStatus } from "@prisma/client";
import { buildEntityHrefLanguages } from "@/lib/seo/page-metadata";
import { prisma } from "@/server/db/prisma";
import { pathsPerLocale } from "@/server/seo/locale-slug-paths";
import { getLocaleModeSnapshot } from "@/server/settings/locale-mode";

async function hrefLanguagesForEntity(
  kind: "product" | "category" | "brand" | "page",
  baseSlug: string,
  translations: { locale: string; slug: string | null }[],
): Promise<Record<string, string>> {
  const { enabled } = await getLocaleModeSnapshot();
  return buildEntityHrefLanguages(pathsPerLocale(kind, baseSlug, translations), enabled);
}

export async function productHrefLanguages(productId: string): Promise<Record<string, string>> {
  const row = await prisma.product.findFirst({
    where: { id: productId, deletedAt: null, status: ProductStatus.PUBLISHED },
    select: { slug: true, translations: { select: { locale: true, slug: true } } },
  });
  if (!row) return {};
  return hrefLanguagesForEntity("product", row.slug, row.translations);
}

export async function categoryHrefLanguages(categoryId: string): Promise<Record<string, string>> {
  const row = await prisma.category.findFirst({
    where: { id: categoryId, deletedAt: null, isActive: true },
    select: { slug: true, translations: { select: { locale: true, slug: true } } },
  });
  if (!row) return {};
  return hrefLanguagesForEntity("category", row.slug, row.translations);
}

export async function brandHrefLanguages(brandId: string): Promise<Record<string, string>> {
  const row = await prisma.brand.findFirst({
    where: { id: brandId, deletedAt: null, isActive: true },
    select: { slug: true, translations: { select: { locale: true, slug: true } } },
  });
  if (!row) return {};
  return hrefLanguagesForEntity("brand", row.slug, row.translations);
}

export async function cmsPageHrefLanguages(pageId: string): Promise<Record<string, string>> {
  const row = await prisma.page.findFirst({
    where: { id: pageId, isPublished: true },
    select: { slug: true, translations: { select: { locale: true, slug: true } } },
  });
  if (!row) return {};
  return hrefLanguagesForEntity("page", row.slug, row.translations);
}

export function canonicalEntityPath(
  kind: "product" | "category" | "brand" | "page",
  baseSlug: string,
  translations: { locale: string; slug: string | null }[],
  locale: ShopLocale,
): string {
  return pathsPerLocale(kind, baseSlug, translations)[locale];
}