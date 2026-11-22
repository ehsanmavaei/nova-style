import { ProductStatus } from "@prisma/client";
import { availableToSell } from "@/lib/inventory/availability";
import { effectiveUnitPriceToman } from "@/lib/catalog/sale-price";
import type { ShopLocale } from "@/i18n/config";
import { collatorLocale } from "@/lib/search/normalize-query";
import { resolveLocale } from "@/lib/i18n/resolve-locale";
import { prisma } from "@/server/db/prisma";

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

export async function listProductsInCategory(categorySlug: string, filters: ListingFilters) {
  const category = await prisma.category.findFirst({
    where: { slug: categorySlug, deletedAt: null, isActive: true },
  });
  if (!category) {
    return null;
  }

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
    include: {
      brand: { select: { name: true, slug: true } },
      variants: { where: { deletedAt: null, isActive: true }, orderBy: { sortOrder: "asc" } },
      images: { orderBy: { sortOrder: "asc" }, take: 1 },
    },
  });

  const now = new Date();
  const mapped = products.map((p) => {
    const prices = p.variants.map((v) => effectiveUnitPriceToman(v, now));
    const minPrice = prices.length ? Math.min(...prices) : 0;
    const maxAvailable = Math.max(
      ...p.variants.map((v) => availableToSell(v.onHand, v.reserved)),
      0,
    );
    return { product: p, minPrice, maxAvailable };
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
  const locale = await resolveLocale();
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
    include: { attribute: { select: { slug: true, name: true } } },
    orderBy: [{ attribute: { sortOrder: "asc" } }, { sortOrder: "asc" }],
  });

  const attributes: ListingAttributeOption[] = attributeOptions.map((v) => ({
    attributeSlug: v.attribute.slug,
    attributeName: v.attribute.name,
    valueSlug: v.slug,
    valueLabel: v.value,
  }));

  const brands = await prisma.brand.findMany({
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
    orderBy: { name: "asc" },
    select: { name: true, slug: true },
  });

  return { category, products: slice, total, page, pageSize, brands, attributes };
}

export async function listBrandProducts(brandSlug: string, filters: ListingFilters) {
  const brand = await prisma.brand.findFirst({
    where: { slug: brandSlug, deletedAt: null, isActive: true },
  });
  if (!brand) {
    return null;
  }
  const products = await prisma.product.findMany({
    where: {
      deletedAt: null,
      status: ProductStatus.PUBLISHED,
      brandId: brand.id,
    },
    include: {
      brand: { select: { name: true, slug: true } },
      variants: { where: { deletedAt: null, isActive: true }, orderBy: { sortOrder: "asc" } },
      images: { orderBy: { sortOrder: "asc" }, take: 1 },
    },
  });
  const now = new Date();
  const mapped = products.map((p) => {
    const prices = p.variants.map((v) => effectiveUnitPriceToman(v, now));
    const minPrice = prices.length ? Math.min(...prices) : 0;
    return { product: p, minPrice };
  });
  const sort = filters.sort ?? "new";
  const locale = await resolveLocale();
  const sorted = sortProductsSync(
    mapped.map((r) => ({ ...r.product, minPrice: r.minPrice })),
    sort,
    locale,
  );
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
