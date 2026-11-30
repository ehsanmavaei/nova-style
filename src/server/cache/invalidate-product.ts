import { revalidateTag } from "next/cache";
import { prisma } from "@/server/db/prisma";
import { getRedis, hasRedis } from "@/server/redis/get-redis";

export function productCacheTagById(productId: string): string {
  return `product-${productId}`;
}

export function productCacheTagBySlug(slug: string): string {
  return `product-slug-${slug}`;
}

export async function invalidateProduct(
  productId: string,
  slugHint?: string,
  previousSlug?: string,
): Promise<void> {
  let slug = slugHint;
  if (!slug) {
    const row = await prisma.product.findUnique({
      where: { id: productId },
      select: { slug: true },
    });
    slug = row?.slug;
  }
  if (hasRedis()) {
    const redis = getRedis();
    await redis.del(`product:${productId}`);
    if (slug) {
      await redis.del(`product:slug:${slug}`);
    }
    if (previousSlug && previousSlug !== slug) {
      await redis.del(`product:slug:${previousSlug}`);
    }
  }
  try {
    revalidateTag(productCacheTagById(productId));
    if (slug) {
      revalidateTag(productCacheTagBySlug(slug));
    }
    if (previousSlug && previousSlug !== slug) {
      revalidateTag(productCacheTagBySlug(previousSlug));
    }
  } catch {
    // Outside a Next.js request (e.g. Vitest) tag revalidation is unavailable.
  }
}
