import type { ShopLocale } from "@/i18n/config";
import { prisma } from "@/server/db/prisma";

export async function resolveActiveCategoryIdBySlug(
  slug: string,
  locale: ShopLocale,
): Promise<string | null> {
  const byLocale = await prisma.categoryTranslation.findFirst({
    where: {
      locale,
      slug,
      category: { deletedAt: null, isActive: true },
    },
    select: { categoryId: true },
  });
  if (byLocale) return byLocale.categoryId;

  const byShared = await prisma.category.findFirst({
    where: { slug, deletedAt: null, isActive: true },
    select: { id: true },
  });
  return byShared?.id ?? null;
}