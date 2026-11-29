import type { ShopLocale } from "@/i18n/config";
import { ProductStatus } from "@prisma/client";
import { prisma } from "@/server/db/prisma";

/** Lookup order: locale translation slug → shared product slug. */
export async function resolvePublishedProductIdBySlug(
  slug: string,
  locale: ShopLocale,
): Promise<{ productId: string; sharedSlug: string } | null> {
  const byLocaleSlug = await prisma.productTranslation.findFirst({
    where: {
      locale,
      slug,
      product: { deletedAt: null, status: ProductStatus.PUBLISHED },
    },
    select: { productId: true, product: { select: { slug: true } } },
  });
  if (byLocaleSlug) {
    return { productId: byLocaleSlug.productId, sharedSlug: byLocaleSlug.product.slug };
  }

  const byShared = await prisma.product.findFirst({
    where: { slug, deletedAt: null, status: ProductStatus.PUBLISHED },
    select: { id: true, slug: true },
  });
  if (byShared) {
    return { productId: byShared.id, sharedSlug: byShared.slug };
  }

  return null;
}