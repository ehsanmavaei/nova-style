import { unstable_cache } from "next/cache";
import type { ShopLocale } from "@/i18n/config";
import { getActiveLocale } from "@/lib/i18n";
import { mapCategoryForStorefront } from "@/server/content/category-map";
import { prisma } from "@/server/db/prisma";
import { MAX_HOME_CATEGORY_CARDS } from "@/lib/catalog/category-home-cards";

export type HomeCategoryCardItem = {
  name: string;
  slug: string;
  href: string;
  imageKey: string | null;
  iconName: string | null;
};

const STOREFRONT_CACHE_SEC = 300;

function storefrontCacheEnabled(): boolean {
  return process.env.VITEST !== "true";
}

const trLocales = (locale: ShopLocale) => ({ where: { locale: { in: [locale, "fa"] as ShopLocale[] } } });

async function loadHomeCategoryCardsUncached(locale: ShopLocale): Promise<HomeCategoryCardItem[]> {
  const rows = await prisma.category.findMany({
    where: {
      deletedAt: null,
      isActive: true,
      showInHomeCards: true,
    },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    take: MAX_HOME_CATEGORY_CARDS,
    select: {
      id: true,
      slug: true,
      imageKey: true,
      iconName: true,
      translations: trLocales(locale),
    },
  });

  return rows.map((c) => {
    const mapped = mapCategoryForStorefront(c, c.translations, locale);
    return {
      name: mapped.name,
      slug: mapped.slug,
      href: `/c/${mapped.slug}`,
      imageKey: c.imageKey,
      iconName: c.iconName,
    };
  });
}

export function loadHomeCategoryCards(locale?: ShopLocale): Promise<HomeCategoryCardItem[]> {
  const loc = locale ?? getActiveLocale();
  if (!storefrontCacheEnabled()) {
    return loadHomeCategoryCardsUncached(loc);
  }
  return unstable_cache(() => loadHomeCategoryCardsUncached(loc), ["home-category-cards-v2", loc], {
    revalidate: STOREFRONT_CACHE_SEC,
    tags: ["homepage", "categories"],
  })();
}