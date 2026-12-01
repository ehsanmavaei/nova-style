import { unstable_cache } from "next/cache";
import type { ShopLocale } from "@/i18n/config";
import { ProductStatus } from "@prisma/client";
import { prisma } from "@/server/db/prisma";
import { mapStoreProduct, storeProductInclude } from "@/server/content/product-map";
import { getContentPrimaryLocale } from "@/server/settings/locale-mode";
import { resolvePublishedProductIdBySlug } from "@/server/content/resolve-product-slug";
import { productCacheTagBySlug } from "@/server/cache/invalidate-product";

async function loadStoreProductUncached(slug: string, locale: ShopLocale) {
  const contentPrimary = await getContentPrimaryLocale();
  const resolved = await resolvePublishedProductIdBySlug(slug, locale);
  if (!resolved) {
    return null;
  }

  const product = await prisma.product.findFirst({
    where: { id: resolved.productId, deletedAt: null, status: ProductStatus.PUBLISHED },
    include: storeProductInclude(locale, contentPrimary),
  });
  if (!product) {
    return null;
  }
  return mapStoreProduct(product, locale, contentPrimary);
}

export function loadStoreProduct(slug: string, locale: ShopLocale) {
  if (process.env.VITEST === "true") {
    return loadStoreProductUncached(slug, locale);
  }
  return unstable_cache(
    () => loadStoreProductUncached(slug, locale),
    ["store-product-v3", slug, locale],
    { revalidate: 300, tags: [productCacheTagBySlug(slug)] },
  )();
}

export type { StoreProduct } from "@/server/content/product-map";