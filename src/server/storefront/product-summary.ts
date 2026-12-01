import { unstable_cache } from "next/cache";
import { ProductStatus } from "@prisma/client";
import type { ShopLocale } from "@/i18n/config";
import { availableToSell } from "@/lib/inventory/availability";
import { effectiveUnitPriceToman } from "@/lib/catalog/sale-price";
import { resolveLocale } from "@/lib/i18n/resolve-locale";
import { groupProductTranslations, localizeProductText } from "@/server/content/product";
import { prismaTranslationWhere } from "@/server/content/translation-locales";
import { getContentPrimaryLocale } from "@/server/settings/locale-mode";
import { resolvePublishedProductIdBySlug } from "@/server/content/resolve-product-slug";
import { productCacheTagBySlug } from "@/server/cache/invalidate-product";
import { prisma } from "@/server/db/prisma";
import { getRedis, hasRedis } from "@/server/redis/get-redis";

export type StorefrontProductSummary = {
  productId: string;
  slug: string;
  name: string;
  minPrice: number;
  variants: {
    id: string;
    sku: string;
    price: number;
    unitPrice: number;
    available: number;
    allowBackorder: boolean;
  }[];
};

export async function loadProductSummaryUncached(
  slug: string,
  locale: ShopLocale,
): Promise<StorefrontProductSummary | null> {
  const contentPrimary = await getContentPrimaryLocale();
  const resolved = await resolvePublishedProductIdBySlug(slug, locale);
  if (!resolved) {
    return null;
  }
  const product = await prisma.product.findFirst({
    where: { id: resolved.productId, deletedAt: null, status: ProductStatus.PUBLISHED },
    select: {
      id: true,
      slug: true,
      name: true,
      shortDescription: true,
      description: true,
      seoTitle: true,
      seoDescription: true,
      normalizedName: true,
      allowBackorder: true,
      translations: prismaTranslationWhere(locale, contentPrimary),
      variants: {
        where: { deletedAt: null, isActive: true },
        orderBy: { sortOrder: "asc" },
        select: {
          id: true,
          sku: true,
          price: true,
          salePrice: true,
          saleStartsAt: true,
          saleEndsAt: true,
          onHand: true,
          reserved: true,
        },
      },
    },
  });
  if (!product) {
    return null;
  }
  const grouped = groupProductTranslations(
    product.translations.map((t) => ({ ...t, productId: product.id })),
    locale,
    contentPrimary,
  );
  const text = localizeProductText(resolved.sharedSlug, locale, grouped.get(product.id), product, contentPrimary);

  const now = new Date();
  const variants = product.variants.map((v) => {
    const unitPrice = effectiveUnitPriceToman(v, now);
    return {
      id: v.id,
      sku: v.sku,
      price: v.price,
      unitPrice,
      available: availableToSell(v.onHand, v.reserved),
      allowBackorder: product.allowBackorder,
    };
  });
  const minPrice = variants.length ? Math.min(...variants.map((v) => v.unitPrice)) : 0;
  return {
    productId: product.id,
    slug: text.storefrontSlug,
    name: text.name,
    minPrice,
    variants,
  };
}

async function readRedisSummary(slug: string, locale: ShopLocale): Promise<StorefrontProductSummary | null> {
  if (!hasRedis()) {
    return null;
  }
  const raw = await getRedis().get(`product:slug:${locale}:${slug}`);
  if (!raw) {
    return null;
  }
  return JSON.parse(raw) as StorefrontProductSummary;
}

async function writeRedisSummary(
  slug: string,
  locale: ShopLocale,
  summary: StorefrontProductSummary,
): Promise<void> {
  if (!hasRedis()) {
    return;
  }
  const redis = getRedis();
  const payload = JSON.stringify(summary);
  await redis.set(`product:slug:${locale}:${slug}`, payload, "EX", 120);
  await redis.set(`product:${locale}:${summary.productId}`, payload, "EX", 120);
}

export async function getStorefrontProductSummary(
  slug: string,
  locale?: ShopLocale,
): Promise<StorefrontProductSummary | null> {
  const loc = (locale ?? (await resolveLocale())) as ShopLocale;
  const fromRedis = await readRedisSummary(slug, loc);
  if (fromRedis) {
    return fromRedis;
  }
  const fromNext = await unstable_cache(
    () => loadProductSummaryUncached(slug, loc),
    [`storefront-product-summary-${loc}-${slug}`],
    {
      tags: [productCacheTagBySlug(slug)],
      revalidate: 120,
    },
  )();
  if (fromNext) {
    await writeRedisSummary(slug, loc, fromNext);
  }
  return fromNext;
}