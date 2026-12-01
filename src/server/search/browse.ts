import { ProductStatus } from "@prisma/client";
import type { ShopLocale } from "@/i18n/config";
import { listingProductInclude, mapListingProducts } from "@/server/content/listing-product";
import { resolveActiveCategoryIdBySlug } from "@/server/content/resolve-category-slug";
import { prisma } from "@/server/db/prisma";
import { getContentPrimaryLocale } from "@/server/settings/locale-mode";

export type BrowseSort = "new" | "sale";

export async function browsePublishedProducts(
  options: {
    page?: number;
    pageSize?: number;
    categorySlug?: string;
    sort?: BrowseSort;
  },
  locale: ShopLocale = "fa",
) {
  const contentPrimary = await getContentPrimaryLocale();
  const page = Math.max(1, options.page ?? 1);
  const pageSize = options.pageSize ?? 24;
  const sort = options.sort === "sale" ? "sale" : "new";

  let categoryId: string | undefined;
  if (options.categorySlug?.trim()) {
    categoryId = (await resolveActiveCategoryIdBySlug(options.categorySlug.trim(), locale)) ?? undefined;
    if (!categoryId) {
      return { items: [], total: 0, page, pageSize };
    }
  }

  const now = new Date();
  const where = {
    deletedAt: null,
    status: ProductStatus.PUBLISHED,
    ...(categoryId ? { categories: { some: { categoryId } } } : {}),
    ...(sort === "sale"
      ? {
          variants: {
            some: {
              deletedAt: null,
              isActive: true,
              salePrice: { not: null },
              OR: [
                { saleStartsAt: null, saleEndsAt: null },
                { saleStartsAt: { lte: now }, saleEndsAt: { gte: now } },
                { saleStartsAt: { lte: now }, saleEndsAt: null },
                { saleStartsAt: null, saleEndsAt: { gte: now } },
              ],
            },
          },
        }
      : {}),
  };

  const total = await prisma.product.count({ where });
  const rows = await prisma.product.findMany({
    where,
    orderBy: sort === "sale" ? { updatedAt: "desc" } : { publishedAt: "desc" },
    skip: (page - 1) * pageSize,
    take: pageSize,
    include: listingProductInclude(locale, contentPrimary),
  });

  return { items: mapListingProducts(rows, locale, contentPrimary), total, page, pageSize };
}