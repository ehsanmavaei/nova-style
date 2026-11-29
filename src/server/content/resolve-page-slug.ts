import type { ShopLocale } from "@/i18n/config";
import { prisma } from "@/server/db/prisma";

export async function resolvePublishedPageIdBySlug(
  slug: string,
  locale: ShopLocale,
): Promise<string | null> {
  const byLocale = await prisma.pageTranslation.findFirst({
    where: {
      locale,
      slug,
      page: { isPublished: true },
    },
    select: { pageId: true },
  });
  if (byLocale) return byLocale.pageId;

  const byShared = await prisma.page.findFirst({
    where: { slug, isPublished: true },
    select: { id: true },
  });
  return byShared?.id ?? null;
}