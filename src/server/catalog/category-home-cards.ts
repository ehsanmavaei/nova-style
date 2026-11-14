import { MAX_HOME_CATEGORY_CARDS } from "@/lib/catalog/category-home-cards";
import { prisma } from "@/server/db/prisma";
import { t } from "@/lib/i18n";

export { MAX_HOME_CATEGORY_CARDS };

export async function countHomeCardCategories(excludeId?: string): Promise<number> {
  return prisma.category.count({
    where: {
      deletedAt: null,
      showInHomeCards: true,
      ...(excludeId ? { id: { not: excludeId } } : {}),
    },
  });
}

export async function assertCanEnableHomeCard(
  enabling: boolean,
  excludeId?: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  if (!enabling) {
    return { ok: true };
  }
  const count = await countHomeCardCategories(excludeId);
  if (count >= MAX_HOME_CATEGORY_CARDS) {
    return { ok: false, error: t("catalog.errors.homeCardsLimit") };
  }
  return { ok: true };
}