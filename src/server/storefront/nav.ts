import { unstable_cache } from "next/cache";
import { MenuLocation, ProductStatus } from "@prisma/client";
import { prisma } from "@/server/db/prisma";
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
