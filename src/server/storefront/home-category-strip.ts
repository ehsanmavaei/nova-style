import { unstable_cache } from "next/cache";
import { ProductStatus } from "@prisma/client";
import type { ShopLocale } from "@/i18n/config";
import { getActiveLocale } from "@/lib/i18n";
import { mapCategoryForStorefront } from "@/server/content/category-map";
import { prismaTranslationWhere } from "@/server/content/translation-locales";
import { prisma } from "@/server/db/prisma";
import { getContentPrimaryLocale } from "@/server/settings/locale-mode";

export type HomeCategoryStripItem = {
  id: string;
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

async function loadHomeCategoryStripItemsUncached(locale: ShopLocale): Promise<HomeCategoryStripItem[]> {
  const contentPrimary = await getContentPrimaryLocale();
  const categories = await prisma.category.findMany({
    where: {
      deletedAt: null,
      isActive: true,
      parentId: null,
      showInHomeCards: false,
    },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    select: {
      id: true,
      slug: true,
      name: true,
      description: true,
      seoTitle: true,
      seoDescription: true,
      imageKey: true,
      iconName: true,
      showInHomeStripWhenEmpty: true,
      translations: prismaTranslationWhere(locale, contentPrimary),
      children: {
        where: { deletedAt: null, isActive: true },
        select: { id: true },
      },
    },
  });

  if (categories.length === 0) {
    return [];
  }

  const treeIdsByRoot = new Map<string, string[]>();
  const allCategoryIds = new Set<string>();
  for (const c of categories) {
    const ids = [c.id, ...c.children.map((ch) => ch.id)];
    treeIdsByRoot.set(c.id, ids);
    for (const id of ids) {
      allCategoryIds.add(id);
    }
  }

  const idList = [...allCategoryIds];
  const publishedProducts = await prisma.product.findMany({
    where: {
      deletedAt: null,
      status: ProductStatus.PUBLISHED,
      OR: [
        { primaryCategoryId: { in: idList } },
        { categories: { some: { categoryId: { in: idList } } } },
      ],
    },
    select: {
      id: true,
      primaryCategoryId: true,
      categories: { select: { categoryId: true } },
    },
  });

  const productIdsByRoot = new Map<string, Set<string>>();
  for (const root of categories) {
    productIdsByRoot.set(root.id, new Set());
  }

  const idToRoot = new Map<string, string>();
  for (const c of categories) {
    for (const id of treeIdsByRoot.get(c.id) ?? []) {
      idToRoot.set(id, c.id);
    }
  }

  for (const p of publishedProducts) {
    const linked = new Set<string>();
    if (p.primaryCategoryId) linked.add(p.primaryCategoryId);
    for (const link of p.categories) {
      linked.add(link.categoryId);
    }
    const roots = new Set<string>();
    for (const cid of linked) {
      const root = idToRoot.get(cid);
      if (root) roots.add(root);
    }
    for (const root of roots) {
      productIdsByRoot.get(root)?.add(p.id);
    }
  }

  return categories
    .filter((c) => {
      const count = productIdsByRoot.get(c.id)?.size ?? 0;
      return count > 0 || c.showInHomeStripWhenEmpty;
    })
    .map((c) => {
      const mapped = mapCategoryForStorefront(c, c.translations, locale, contentPrimary);
      return {
        id: c.id,
        name: mapped.name,
        slug: mapped.slug,
        href: `/c/${mapped.slug}`,
        imageKey: c.imageKey,
        iconName: c.iconName,
      };
    });
}

export function loadHomeCategoryStripItems(locale?: ShopLocale): Promise<HomeCategoryStripItem[]> {
  const loc = locale ?? getActiveLocale();
  if (!storefrontCacheEnabled()) {
    return loadHomeCategoryStripItemsUncached(loc);
  }
  return unstable_cache(() => loadHomeCategoryStripItemsUncached(loc), ["home-category-strip-v4", loc], {
    revalidate: STOREFRONT_CACHE_SEC,
    tags: ["homepage", "categories"],
  })();
}