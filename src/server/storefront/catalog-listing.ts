import { ProductStatus } from "@prisma/client";
import { availableToSell } from "@/lib/inventory/availability";
import { effectiveUnitPriceToman } from "@/lib/catalog/sale-price";
import type { ShopLocale } from "@/i18n/config";
import { collatorLocale } from "@/lib/search/normalize-query";
import { prisma } from "@/server/db/prisma";
import { mapCategoryForStorefront } from "@/server/content/category-map";
import {
  groupTranslationsByParent,
  mergedName,
  mergedSlug,
  mergedTextField,
  requirePrimaryRow,
} from "@/server/content/entity-merge";
import { listingProductInclude, mapListingProduct, mapListingProducts } from "@/server/content/listing-product";
import { resolveActiveCategoryIdBySlug } from "@/server/content/resolve-category-slug";
import { prismaTranslationWhere } from "@/server/content/translation-locales";
import { getContentPrimaryLocale } from "@/server/settings/locale-mode";

export type ListingSort = "new" | "price_asc" | "price_desc" | "name";

export type ListingFilters = {
  brand?: string;
  attr?: string;
  sale?: boolean;
  stock?: "in" | "out";
  min?: number;
  max?: number;
  sort?: ListingSort;
  page?: number;
  pageSize?: number;
};

export type ListingAttributeOption = {
  attributeSlug: string;
  attributeName: string;
  valueSlug: string;
  valueLabel: string;
};

function parseAttrFilter(raw?: string): { attributeSlug: string; valueSlug: string } | null {
  if (!raw?.includes(":")) {
    return null;
  }
  const [attributeSlug, valueSlug] = raw.split(":", 2);
  if (!attributeSlug?.trim() || !valueSlug?.trim()) {
    return null;
  }
  return { attributeSlug: attributeSlug.trim(), valueSlug: valueSlug.trim() };
}

function variantOnSale(
  v: { price: number; salePrice: number | null; saleStartsAt: Date | null; saleEndsAt: Date | null },
  at: Date,
): boolean {
  return effectiveUnitPriceToman(v, at) < v.price;
}

function sortProductsSync<T extends { name: string; publishedAt: Date | null; minPrice: number }>(
  rows: T[],
  sort: ListingSort,
  locale: ShopLocale,
): T[] {
  const copy = [...rows];
  if (sort === "name") {
    copy.sort((a, b) => a.name.localeCompare(b.name, collatorLocale(locale)));
  } else if (sort === "price_asc") {
    copy.sort((a, b) => a.minPrice - b.minPrice);
  } else if (sort === "price_desc") {
    copy.sort((a, b) => b.minPrice - a.minPrice);
  } else {
    copy.sort((a, b) => (b.publishedAt?.getTime() ?? 0) - (a.publishedAt?.getTime() ?? 0));
  }
  return copy;
}

export async function listProductsInCategory(
  categorySlug: string,
  filters: ListingFilters,
  locale: ShopLocale,
) {
  const contentPrimary = await getContentPrimaryLocale();
  const categoryId = await resolveActiveCategoryIdBySlug(categorySlug, locale);
  if (!categoryId) {
    return null;
  }

  const categoryRow = await prisma.category.findFirst({
    where: { id: categoryId, deletedAt: null, isActive: true },
    select: { id: true, slug: true, translations: prismaTranslationWhere(locale, contentPrimary) },
  });
  if (!categoryRow) {
    return null;
  }
  const category = mapCategoryForStorefront(categoryRow, categoryRow.translations, locale, contentPrimary);

  const attr = parseAttrFilter(filters.attr);
  const products = await prisma.product.findMany({
    where: {
      deletedAt: null,
      status: ProductStatus.PUBLISHED,
      categories: { some: { categoryId: category.id } },
      ...(filters.brand ? { brand: { slug: filters.brand, deletedAt: null } } : {}),
      ...(attr
        ? {
            variants: {
              some: {
                deletedAt: null,
                isActive: true,
                values: {
                  some: {
                    attributeValue: {
                      slug: attr.valueSlug,
                      attribute: { slug: attr.attributeSlug },
                    },
                  },
                },
              },
            },
          }
        : {}),
      ...(filters.sale
        ? { variants: { some: { deletedAt: null, isActive: true, salePrice: { not: null } } } }
        : {}),
    },
    include: listingProductInclude(locale, contentPrimary),
  });

  const now = new Date();
  const mapped = products.map((p) => {
    const localized = mapListingProduct(p, locale, contentPrimary);
    const prices = localized.variants.map((v) => effectiveUnitPriceToman(v, now));
    const minPrice = prices.length ? Math.min(...prices) : 0;
    const maxAvailable = Math.max(
      ...localized.variants.map((v) => availableToSell(v.onHand, v.reserved)),
      0,
    );
    return { product: localized, minPrice, maxAvailable };
  });

  const filtered = mapped.filter((row) => {
    if (filters.min != null && row.minPrice < filters.min) return false;
    if (filters.max != null && row.minPrice > filters.max) return false;
    if (filters.stock === "in" && row.maxAvailable <= 0) return false;
    if (filters.stock === "out" && row.maxAvailable > 0) return false;
    if (filters.sale && !row.product.variants.some((v) => variantOnSale(v, now))) return false;
    return true;
  });

  const sort = filters.sort ?? "new";
  const sorted = sortProductsSync(
    filtered.map((r) => ({
      ...r.product,
      minPrice: r.minPrice,
      maxAvailable: r.maxAvailable,
    })),
    sort,
    locale,
  );

  const page = Math.max(1, filters.page ?? 1);
  const pageSize = filters.pageSize ?? 24;
  const total = sorted.length;
  const slice = sorted.slice((page - 1) * pageSize, page * pageSize);

  const attributeOptions = await prisma.attributeValue.findMany({
    where: {
      variantLinks: {
        some: {
          variant: {
            deletedAt: null,
            isActive: true,
            product: {
              deletedAt: null,
              status: ProductStatus.PUBLISHED,
              categories: { some: { categoryId: category.id } },
            },
          },
        },
      },
    },
    include: {
      translations: prismaTranslationWhere(locale, contentPrimary),
      attribute: {
        select: { id: true, slug: true, name: true, translations: prismaTranslationWhere(locale, contentPrimary) },
      },
    },
    orderBy: [{ attribute: { sortOrder: "asc" } }, { sortOrder: "asc" }],
  });

  const attributes: ListingAttributeOption[] = attributeOptions.map((v) => {
    const attrGrouped = groupTranslationsByParent(
      v.attribute.translations.map((t) => ({ ...t, attributeId: v.attribute.id })),
      "attributeId",
      locale,
      contentPrimary,
    ).get(v.attribute.id);
    const valGrouped = groupTranslationsByParent(
      v.translations.map((t) => ({ ...t, attributeValueId: v.id })),
      "attributeValueId",
      locale,
      contentPrimary,
    ).get(v.id);
    const attrPrimary = requirePrimaryRow(attrGrouped, "attribute", contentPrimary);
    const valPrimary = requirePrimaryRow(valGrouped, "attribute_value", contentPrimary);
    return {
      attributeSlug: v.attribute.slug,
      attributeName:
        mergedTextField(
          locale,
          contentPrimary,
          attrPrimary.name,
          attrGrouped?.active?.name,
          attrGrouped?.alternate?.name,
          v.attribute.name,
        ) ?? attrPrimary.name,
      valueSlug: v.slug,
      valueLabel:
        mergedTextField(
          locale,
          contentPrimary,
          valPrimary.value,
          valGrouped?.active?.value,
          valGrouped?.alternate?.value,
          v.value,
        ) ?? valPrimary.value,
    };
  });

  const brandRows = await prisma.brand.findMany({
    where: {
      deletedAt: null,
      isActive: true,
      products: {
        some: {
          deletedAt: null,
          status: ProductStatus.PUBLISHED,
          categories: { some: { categoryId: category.id } },
        },
      },
    },
    select: { id: true, slug: true, name: true, translations: prismaTranslationWhere(locale, contentPrimary) },
  });

  const brands = brandRows
    .map((b) => {
      const grouped = groupTranslationsByParent(
        b.translations.map((t) => ({ ...t, brandId: b.id })),
        "brandId",
        locale,
        contentPrimary,
      ).get(b.id);
      const name = mergedName(locale, grouped, "brand", b.name, contentPrimary);
      const slug = mergedSlug(b.slug, locale, grouped?.active?.slug ?? null);
      return { name, slug };
    })
    .sort((a, b) => a.name.localeCompare(b.name, collatorLocale(locale)));

  return { category, products: slice, total, page, pageSize, brands, attributes };
}

export async function listBrandProducts(brandSlug: string, filters: ListingFilters, locale: ShopLocale) {
  const contentPrimary = await getContentPrimaryLocale();
  const brandRow = await prisma.brand.findFirst({
    where: { slug: brandSlug, deletedAt: null, isActive: true },
    select: { id: true, slug: true, name: true, translations: prismaTranslationWhere(locale, contentPrimary) },
  });
  if (!brandRow) {
    return null;
  }
  const grouped = groupTranslationsByParent(
    brandRow.translations.map((t) => ({ ...t, brandId: brandRow.id })),
    "brandId",
    locale,
    contentPrimary,
  ).get(brandRow.id);
  const brand = {
    id: brandRow.id,
    slug: mergedSlug(brandRow.slug, locale, grouped?.active?.slug ?? null),
    name: mergedName(locale, grouped, "brand", brandRow.name, contentPrimary),
  };

  const products = await prisma.product.findMany({
    where: {
      deletedAt: null,
      status: ProductStatus.PUBLISHED,
      brandId: brand.id,
    },
    include: listingProductInclude(locale, contentPrimary),
  });
  const now = new Date();
  const mapped = mapListingProducts(products, locale, contentPrimary).map((product) => {
    const prices = product.variants.map((v) => effectiveUnitPriceToman(v, now));
    const minPrice = prices.length ? Math.min(...prices) : 0;
    return { ...product, minPrice };
  });
  const sort = filters.sort ?? "new";
  const sorted = sortProductsSync(mapped, sort, locale);
  const page = Math.max(1, filters.page ?? 1);
  const pageSize = filters.pageSize ?? 24;
  return {
    brand,
    products: sorted.slice((page - 1) * pageSize, page * pageSize),
    total: sorted.length,
    page,
    pageSize,
    brands: [] as { name: string; slug: string }[],
  };
}