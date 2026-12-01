import { unstable_cache } from "next/cache";
import { MenuLocation, ProductStatus } from "@prisma/client";
import type { ShopLocale } from "@/i18n/config";
import { getActiveLocale } from "@/lib/i18n";
import { prisma } from "@/server/db/prisma";
import { PAID_ORDER_STATUSES } from "@/server/orders/paid-statuses";
import { mapCategoryForStorefront } from "@/server/content/category-map";
import { groupTranslationsByParent, mergedName, mergedSlug } from "@/server/content/entity-merge";
import { listingProductInclude, mapListingProducts } from "@/server/content/listing-product";
import { localizedMenuItemLabel } from "@/server/content/menu-map";
import { resolveHomepageSectionConfig } from "@/server/content/homepage-section-map";
import { mapStoreSettingsText } from "@/server/content/store-settings-map";
import { prismaTranslationWhere } from "@/server/content/translation-locales";
import { getContentPrimaryLocale } from "@/server/settings/locale-mode";
import type { StoreFooterGroup, StoreHeaderLink, StoreNavCategory } from "@/lib/storefront/nav-types";

export type { StoreFooterGroup, StoreHeaderLink, StoreNavCategory };

const STOREFRONT_CACHE_SEC = 300;

function storefrontCacheEnabled(): boolean {
  return process.env.VITEST !== "true";
}

function resolveLocale(locale?: ShopLocale): ShopLocale {
  return locale ?? getActiveLocale();
}

async function loadStoreShellDataUncached(locale: ShopLocale) {
  const contentPrimary = await getContentPrimaryLocale();
  const [settingsRow, menu, footerMenu, categories] = await Promise.all([
    prisma.storeSettings.findUnique({
      where: { id: 1 },
      include: { translations: prismaTranslationWhere(locale, contentPrimary) },
    }),
    prisma.menu.findFirst({
      where: { location: MenuLocation.HEADER },
      include: {
        items: {
          where: { parentId: null },
          orderBy: { sortOrder: "asc" },
          include: {
            translations: prismaTranslationWhere(locale, contentPrimary),
            children: {
              orderBy: { sortOrder: "asc" },
              include: { translations: prismaTranslationWhere(locale, contentPrimary) },
            },
          },
        },
      },
    }),
    prisma.menu.findFirst({
      where: { location: MenuLocation.FOOTER },
      include: {
        items: {
          where: { parentId: null },
          orderBy: { sortOrder: "asc" },
          include: {
            translations: prismaTranslationWhere(locale, contentPrimary),
            children: {
              orderBy: { sortOrder: "asc" },
              include: { translations: prismaTranslationWhere(locale, contentPrimary) },
            },
          },
        },
      },
    }),
    prisma.category.findMany({
      where: {
        deletedAt: null,
        isActive: true,
        parentId: null,
      },
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      select: { id: true, slug: true, name: true, translations: prismaTranslationWhere(locale, contentPrimary) },
    }),
  ]);

  const settings = settingsRow ? mapStoreSettingsText(settingsRow, locale, contentPrimary) : null;

  const headerLinks =
    menu?.items
      .filter((item) => item.isActive)
      .map((item) => ({
        label: localizedMenuItemLabel(item, locale, contentPrimary),
        href: item.href,
        children: item.children
          .filter((c) => c.isActive)
          .map((c) => ({ label: localizedMenuItemLabel(c, locale, contentPrimary), href: c.href })),
      })) ?? [];

  const navCategories: StoreNavCategory[] = categories.map((c) => {
    const mapped = mapCategoryForStorefront(c, c.translations, locale, contentPrimary);
    return {
      name: mapped.name,
      slug: mapped.slug,
      href: `/c/${mapped.slug}`,
    };
  });

  const footerLinks =
    footerMenu?.items
      .filter((item) => item.isActive)
      .flatMap((item) =>
        item.children?.length
          ? item.children
              .filter((c) => c.isActive)
              .map((c) => ({ label: localizedMenuItemLabel(c, locale, contentPrimary), href: c.href }))
          : [{ label: localizedMenuItemLabel(item, locale, contentPrimary), href: item.href }],
      ) ?? [];

  const footerGroups: StoreFooterGroup[] =
    footerMenu?.items
      .filter((item) => item.isActive && item.children.length > 0)
      .map((item) => ({
        title: localizedMenuItemLabel(item, locale, contentPrimary),
        links: item.children
          .filter((c) => c.isActive)
          .map((c) => ({ label: localizedMenuItemLabel(c, locale, contentPrimary), href: c.href })),
      }))
      .filter((g) => g.links.length > 0) ?? [];

  return { settings, headerLinks, footerLinks, footerGroups, navCategories };
}

export function loadStoreShellData(locale?: ShopLocale) {
  const loc = resolveLocale(locale);
  if (!storefrontCacheEnabled()) return loadStoreShellDataUncached(loc);
  return unstable_cache(() => loadStoreShellDataUncached(loc), ["store-shell-v3", loc], {
    revalidate: STOREFRONT_CACHE_SEC,
    tags: ["store-shell"],
  })();
}

async function loadHomepageSectionsUncached(locale: ShopLocale) {
  const contentPrimary = await getContentPrimaryLocale();
  const rows = await prisma.homepageSection.findMany({
    where: { isVisible: true },
    orderBy: { sortOrder: "asc" },
    include: { translations: prismaTranslationWhere(locale, contentPrimary) },
  });
  return rows.map((s) => ({
    ...s,
    config: resolveHomepageSectionConfig(s, locale, contentPrimary),
  }));
}

export function loadHomepageSections(locale?: ShopLocale) {
  const loc = resolveLocale(locale);
  if (!storefrontCacheEnabled()) return loadHomepageSectionsUncached(loc);
  return unstable_cache(() => loadHomepageSectionsUncached(loc), ["homepage-sections-v2", loc], {
    revalidate: STOREFRONT_CACHE_SEC,
    tags: ["homepage"],
  })();
}

async function loadFeaturedProductsUncached(locale: ShopLocale, limit = 8) {
  const contentPrimary = await getContentPrimaryLocale();
  const rows = await prisma.product.findMany({
    where: { deletedAt: null, status: ProductStatus.PUBLISHED, isFeatured: true },
    orderBy: { publishedAt: "desc" },
    take: limit,
    include: listingProductInclude(locale, contentPrimary),
  });
  return mapListingProducts(rows, locale, contentPrimary);
}

export function loadFeaturedProducts(limit = 8, locale?: ShopLocale) {
  const loc = resolveLocale(locale);
  if (!storefrontCacheEnabled()) return loadFeaturedProductsUncached(loc, limit);
  return unstable_cache(
    () => loadFeaturedProductsUncached(loc, limit),
    ["featured-products-v2", loc, String(limit)],
    { revalidate: STOREFRONT_CACHE_SEC, tags: ["homepage", "products"] },
  )();
}

async function loadNewArrivalsUncached(locale: ShopLocale, limit = 8) {
  const contentPrimary = await getContentPrimaryLocale();
  const rows = await prisma.product.findMany({
    where: { deletedAt: null, status: ProductStatus.PUBLISHED },
    orderBy: { publishedAt: "desc" },
    take: limit,
    include: listingProductInclude(locale, contentPrimary),
  });
  return mapListingProducts(rows, locale, contentPrimary);
}

export function loadNewArrivals(limit = 8, locale?: ShopLocale) {
  const loc = resolveLocale(locale);
  if (!storefrontCacheEnabled()) return loadNewArrivalsUncached(loc, limit);
  return unstable_cache(
    () => loadNewArrivalsUncached(loc, limit),
    ["new-arrivals-v2", loc, String(limit)],
    { revalidate: STOREFRONT_CACHE_SEC, tags: ["homepage", "products"] },
  )();
}

async function loadDiscountedProductsUncached(locale: ShopLocale, limit = 8) {
  const contentPrimary = await getContentPrimaryLocale();
  const now = new Date();
  const rows = await prisma.product.findMany({
    where: {
      deletedAt: null,
      status: ProductStatus.PUBLISHED,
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
    },
    orderBy: { updatedAt: "desc" },
    take: limit,
    include: listingProductInclude(locale, contentPrimary),
  });
  return mapListingProducts(rows, locale, contentPrimary);
}

export function loadDiscountedProducts(limit = 8, locale?: ShopLocale) {
  const loc = resolveLocale(locale);
  if (!storefrontCacheEnabled()) return loadDiscountedProductsUncached(loc, limit);
  return unstable_cache(
    () => loadDiscountedProductsUncached(loc, limit),
    ["discounted-products-v2", loc, String(limit)],
    { revalidate: STOREFRONT_CACHE_SEC, tags: ["homepage", "products"] },
  )();
}

async function loadBestsellersUncached(locale: ShopLocale, limit = 12) {
  const contentPrimary = await getContentPrimaryLocale();
  const since = new Date();
  since.setDate(since.getDate() - 90);

  const aggregates = await prisma.orderItem.groupBy({
    by: ["productId"],
    where: {
      productId: { not: null },
      order: {
        status: { in: PAID_ORDER_STATUSES },
        createdAt: { gte: since },
      },
    },
    _sum: { quantity: true },
    orderBy: { _sum: { quantity: "desc" } },
    take: limit * 10,
  });

  const orderedIds = aggregates.map((a) => a.productId).filter((id): id is string => id != null);
  if (orderedIds.length === 0) {
    return [];
  }

  const products = await prisma.product.findMany({
    where: {
      id: { in: orderedIds },
      deletedAt: null,
      status: ProductStatus.PUBLISHED,
    },
    include: listingProductInclude(locale, contentPrimary),
  });

  const byId = new Map(products.map((p) => [p.id, p]));
  const ordered: (typeof products)[number][] = [];
  for (const id of orderedIds) {
    const product = byId.get(id);
    if (product && product.images.length > 0) {
      ordered.push(product);
      if (ordered.length >= limit) break;
    }
  }
  return mapListingProducts(ordered, locale, contentPrimary);
}

export function loadBestsellers(limit = 12, locale?: ShopLocale) {
  const loc = resolveLocale(locale);
  if (!storefrontCacheEnabled()) return loadBestsellersUncached(loc, limit);
  return unstable_cache(
    () => loadBestsellersUncached(loc, limit),
    ["bestsellers-v2", loc, String(limit)],
    { revalidate: STOREFRONT_CACHE_SEC, tags: ["homepage", "products"] },
  )();
}

export type HomeBrandItem = {
  name: string;
  slug: string;
  logoKey: string | null;
};

async function loadHomeBrandsUncached(locale: ShopLocale): Promise<HomeBrandItem[]> {
  const contentPrimary = await getContentPrimaryLocale();
  const rows = await prisma.brand.findMany({
    where: { deletedAt: null, isActive: true },
    orderBy: { name: "asc" },
    take: 12,
    select: { id: true, slug: true, name: true, logoKey: true, translations: prismaTranslationWhere(locale, contentPrimary) },
  });
  return rows.map((b) => {
    const grouped = groupTranslationsByParent(
      b.translations.map((t) => ({ ...t, brandId: b.id })),
      "brandId",
      locale,
      contentPrimary,
    ).get(b.id);
    const name = mergedName(locale, grouped, "brand", b.name, contentPrimary);
    const slug = mergedSlug(b.slug, locale, grouped?.active?.slug ?? null);
    return { name, slug, logoKey: b.logoKey };
  });
}

export function loadHomeBrands(locale?: ShopLocale) {
  const loc = resolveLocale(locale);
  if (!storefrontCacheEnabled()) return loadHomeBrandsUncached(loc);
  return unstable_cache(() => loadHomeBrandsUncached(loc), ["home-brands-v2", loc], {
    revalidate: STOREFRONT_CACHE_SEC,
    tags: ["homepage", "products"],
  })();
}
