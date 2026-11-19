import { unstable_cache } from "next/cache";
import { MenuLocation, ProductStatus } from "@prisma/client";
import { prisma } from "@/server/db/prisma";
import { PAID_ORDER_STATUSES } from "@/server/orders/paid-statuses";
import type { StoreFooterGroup, StoreHeaderLink, StoreNavCategory } from "@/lib/storefront/nav-types";

export type { StoreFooterGroup, StoreHeaderLink, StoreNavCategory };

const STOREFRONT_CACHE_SEC = 300;

function storefrontCacheEnabled(): boolean {
  return process.env.VITEST !== "true";
}

async function loadStoreShellDataUncached() {
  const [settings, menu, footerMenu, categories] = await Promise.all([
    prisma.storeSettings.findUnique({ where: { id: 1 } }),
    prisma.menu.findFirst({
      where: { location: MenuLocation.HEADER },
      include: {
        items: {
          where: { parentId: null },
          orderBy: { sortOrder: "asc" },
          include: { children: { orderBy: { sortOrder: "asc" } } },
        },
      },
    }),
    prisma.menu.findFirst({
      where: { location: MenuLocation.FOOTER },
      include: {
        items: {
          where: { parentId: null },
          orderBy: { sortOrder: "asc" },
          include: { children: { orderBy: { sortOrder: "asc" } } },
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
      select: { name: true, slug: true },
    }),
  ]);

  const headerLinks =
    menu?.items
      .filter((item) => item.isActive)
      .map((item) => ({
        label: item.label,
        href: item.href,
        children: item.children
          .filter((c) => c.isActive)
          .map((c) => ({ label: c.label, href: c.href })),
      })) ?? [];

  const navCategories: StoreNavCategory[] = categories.map((c) => ({
    name: c.name,
    slug: c.slug,
    href: `/c/${c.slug}`,
  }));

  const footerLinks =
    footerMenu?.items
      .filter((item) => item.isActive)
      .flatMap((item) =>
        item.children?.length
          ? item.children
              .filter((c) => c.isActive)
              .map((c) => ({ label: c.label, href: c.href }))
          : [{ label: item.label, href: item.href }],
      ) ?? [];

  const footerGroups: StoreFooterGroup[] =
    footerMenu?.items
      .filter((item) => item.isActive && item.children.length > 0)
      .map((item) => ({
        title: item.label,
        links: item.children
          .filter((c) => c.isActive)
          .map((c) => ({ label: c.label, href: c.href })),
      }))
      .filter((g) => g.links.length > 0) ?? [];

  return { settings, headerLinks, footerLinks, footerGroups, navCategories };
}

export function loadStoreShellData() {
  if (!storefrontCacheEnabled()) return loadStoreShellDataUncached();
  return unstable_cache(loadStoreShellDataUncached, ["store-shell-v2"], {
    revalidate: STOREFRONT_CACHE_SEC,
    tags: ["store-shell"],
  })();
}

async function loadHomepageSectionsUncached() {
  return prisma.homepageSection.findMany({
    where: { isVisible: true },
    orderBy: { sortOrder: "asc" },
  });
}

export function loadHomepageSections() {
  if (!storefrontCacheEnabled()) return loadHomepageSectionsUncached();
  return unstable_cache(loadHomepageSectionsUncached, ["homepage-sections-v1"], {
    revalidate: STOREFRONT_CACHE_SEC,
    tags: ["homepage"],
  })();
}

async function loadFeaturedProductsUncached(limit = 8) {
  return prisma.product.findMany({
    where: { deletedAt: null, status: ProductStatus.PUBLISHED, isFeatured: true },
    orderBy: { publishedAt: "desc" },
    take: limit,
    include: {
      variants: { where: { deletedAt: null, isActive: true }, orderBy: { sortOrder: "asc" }, take: 1 },
      images: { orderBy: { sortOrder: "asc" }, take: 1 },
    },
  });
}

export function loadFeaturedProducts(limit = 8) {
  if (!storefrontCacheEnabled()) return loadFeaturedProductsUncached(limit);
  return unstable_cache(
    () => loadFeaturedProductsUncached(limit),
    ["featured-products-v1", String(limit)],
    { revalidate: STOREFRONT_CACHE_SEC, tags: ["homepage", "products"] },
  )();
}

async function loadNewArrivalsUncached(limit = 8) {
  return prisma.product.findMany({
    where: { deletedAt: null, status: ProductStatus.PUBLISHED },
    orderBy: { publishedAt: "desc" },
    take: limit,
    include: {
      variants: { where: { deletedAt: null, isActive: true }, orderBy: { sortOrder: "asc" }, take: 1 },
      images: { orderBy: { sortOrder: "asc" }, take: 1 },
    },
  });
}

export function loadNewArrivals(limit = 8) {
  if (!storefrontCacheEnabled()) return loadNewArrivalsUncached(limit);
  return unstable_cache(
    () => loadNewArrivalsUncached(limit),
    ["new-arrivals-v1", String(limit)],
    { revalidate: STOREFRONT_CACHE_SEC, tags: ["homepage", "products"] },
  )();
}

async function loadDiscountedProductsUncached(limit = 8) {
  const now = new Date();
  return prisma.product.findMany({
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
    include: {
      variants: { where: { deletedAt: null, isActive: true }, orderBy: { sortOrder: "asc" }, take: 1 },
      images: { orderBy: { sortOrder: "asc" }, take: 1 },
    },
  });
}

export function loadDiscountedProducts(limit = 8) {
  if (!storefrontCacheEnabled()) return loadDiscountedProductsUncached(limit);
  return unstable_cache(
    () => loadDiscountedProductsUncached(limit),
    ["discounted-products-v1", String(limit)],
    { revalidate: STOREFRONT_CACHE_SEC, tags: ["homepage", "products"] },
  )();
}

const homeProductCarouselInclude = {
  variants: { where: { deletedAt: null, isActive: true }, orderBy: { sortOrder: "asc" as const }, take: 1 },
  images: { orderBy: { sortOrder: "asc" as const }, take: 1 },
};

async function loadBestsellersUncached(limit = 12) {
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
    include: homeProductCarouselInclude,
  });

  const byId = new Map(products.map((p) => [p.id, p]));
  const ordered: typeof products = [];
  for (const id of orderedIds) {
    const product = byId.get(id);
    if (product && product.images.length > 0) {
      ordered.push(product);
      if (ordered.length >= limit) break;
    }
  }
  return ordered;
}

export function loadBestsellers(limit = 12) {
  if (!storefrontCacheEnabled()) return loadBestsellersUncached(limit);
  return unstable_cache(
    () => loadBestsellersUncached(limit),
    ["bestsellers-v1", String(limit)],
    { revalidate: STOREFRONT_CACHE_SEC, tags: ["homepage", "products"] },
  )();
}

export type HomeBrandItem = {
  name: string;
  slug: string;
  logoKey: string | null;
};

async function loadHomeBrandsUncached(): Promise<HomeBrandItem[]> {
  return prisma.brand.findMany({
    where: { deletedAt: null, isActive: true },
    orderBy: { name: "asc" },
    take: 12,
    select: { name: true, slug: true, logoKey: true },
  });
}

export function loadHomeBrands() {
  if (!storefrontCacheEnabled()) return loadHomeBrandsUncached();
  return unstable_cache(loadHomeBrandsUncached, ["home-brands-v1"], {
    revalidate: STOREFRONT_CACHE_SEC,
    tags: ["homepage", "products"],
  })();
}
