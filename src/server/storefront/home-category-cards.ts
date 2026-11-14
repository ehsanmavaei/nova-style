import { unstable_cache } from "next/cache";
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

async function loadHomeCategoryCardsUncached(): Promise<HomeCategoryCardItem[]> {
  const rows = await prisma.category.findMany({
    where: {
      deletedAt: null,
      isActive: true,
      showInHomeCards: true,
    },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    take: MAX_HOME_CATEGORY_CARDS,
    select: {
      name: true,
      slug: true,
      imageKey: true,
      iconName: true,
    },
  });

  return rows.map((c) => ({
    name: c.name,
    slug: c.slug,
    href: `/c/${c.slug}`,
    imageKey: c.imageKey,
    iconName: c.iconName,
  }));
}

export function loadHomeCategoryCards(): Promise<HomeCategoryCardItem[]> {
  if (!storefrontCacheEnabled()) {
    return loadHomeCategoryCardsUncached();
  }
  return unstable_cache(loadHomeCategoryCardsUncached, ["home-category-cards-v1"], {
    revalidate: STOREFRONT_CACHE_SEC,
    tags: ["homepage", "categories"],
  })();
}