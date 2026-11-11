import { unstable_cache } from "next/cache";
import { ProductStatus } from "@prisma/client";
import { availableToSell } from "@/lib/inventory/availability";
import { effectiveUnitPriceToman } from "@/lib/catalog/sale-price";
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

export async function loadProductSummaryUncached(slug: string): Promise<StorefrontProductSummary | null> {
  const product = await prisma.product.findFirst({
    where: { slug, deletedAt: null, status: ProductStatus.PUBLISHED },
    select: {
      id: true,
      slug: true,
      name: true,
      allowBackorder: true,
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
    slug: product.slug,
    name: product.name,
    minPrice,
    variants,
  };
}

async function readRedisSummary(slug: string): Promise<StorefrontProductSummary | null> {
  if (!hasRedis()) {
    return null;
  }
  const raw = await getRedis().get(`product:slug:${slug}`);
  if (!raw) {
    return null;
  }
  return JSON.parse(raw) as StorefrontProductSummary;
}

async function writeRedisSummary(slug: string, summary: StorefrontProductSummary): Promise<void> {
  if (!hasRedis()) {
    return;
  }
  const redis = getRedis();
  const payload = JSON.stringify(summary);
  await redis.set(`product:slug:${slug}`, payload, "EX", 120);
  await redis.set(`product:${summary.productId}`, payload, "EX", 120);
}

export async function getStorefrontProductSummary(
  slug: string,
): Promise<StorefrontProductSummary | null> {
  const fromRedis = await readRedisSummary(slug);
  if (fromRedis) {
    return fromRedis;
  }
  const fromNext = await unstable_cache(
    () => loadProductSummaryUncached(slug),
    [`storefront-product-summary-${slug}`],
    {
      tags: [productCacheTagBySlug(slug)],
      revalidate: 120,
    },
  )();
  if (fromNext) {
    await writeRedisSummary(slug, fromNext);
  }
  return fromNext;
}
