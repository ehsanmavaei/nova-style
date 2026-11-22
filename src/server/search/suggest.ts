import type { ShopLocale } from "@/i18n/config";
import { collatorLocale, normalizeSearchQuery } from "@/lib/search/normalize-query";
import { normalizeProductSearchName } from "@/lib/persian/normalize-text";
import { isFuzzySubstring } from "@/lib/search/fuzzy-match";
import { prisma } from "@/server/db/prisma";

export type SearchSuggestion = {
  slug: string;
  name: string;
  normalizedName: string;
};

function haystackForItem(item: SearchSuggestion, locale: ShopLocale): string {
  return locale === "fa" ? item.normalizedName : normalizeSearchQuery(item.name, "en");
}

export function rankSearchSuggestions(
  query: string,
  items: SearchSuggestion[],
  locale: ShopLocale,
  limit = 8,
): SearchSuggestion[] {
  const q = normalizeSearchQuery(query, locale);
  if (q.length < 2) {
    return [];
  }
  const scored = items
    .map((item) => {
      const n = haystackForItem(item, locale);
      if (!n.includes(q) && !isFuzzySubstring(q, n)) {
        return null;
      }
      let score = 0;
      if (n.startsWith(q)) {
        score += 100;
      }
      if (n === q) {
        score += 50;
      }
      score += Math.max(0, 20 - n.indexOf(q));
      return { item, score };
    })
    .filter((row): row is { item: SearchSuggestion; score: number } => row !== null)
    .sort(
      (a, b) =>
        b.score - a.score ||
        a.item.name.localeCompare(b.item.name, collatorLocale(locale)),
    );
  return scored.slice(0, limit).map((r) => r.item);
}

export async function searchProductsForStore(
  query: string,
  locale: ShopLocale,
  page = 1,
  pageSize = 24,
) {
  const q = normalizeSearchQuery(query, locale);
  if (q.length < 2) {
    return { items: [], total: 0, page, pageSize };
  }
  const catalog = await loadPublishedProductNames();
  const matches = catalog.filter((p) => {
    const n = haystackForItem(p, locale);
    return n.includes(q) || isFuzzySubstring(q, n);
  });
  const orderedSlugs = rankSearchSuggestions(q, matches, locale, matches.length).map((p) => p.slug);
  const total = orderedSlugs.length;
  const slice = orderedSlugs.slice((page - 1) * pageSize, page * pageSize);
  if (!slice.length) {
    return { items: [], total: 0, page, pageSize };
  }
  const rows = await prisma.product.findMany({
    where: { slug: { in: slice }, deletedAt: null, status: "PUBLISHED" },
    include: {
      brand: { select: { name: true, slug: true } },
      variants: {
        where: { deletedAt: null, isActive: true },
        orderBy: { sortOrder: "asc" },
        take: 1,
      },
      images: { orderBy: { sortOrder: "asc" }, take: 1 },
    },
  });
  const bySlug = new Map(rows.map((r) => [r.slug, r]));
  const items = slice.map((s) => bySlug.get(s)).filter((r) => r != null);
  return { items, total, page, pageSize };
}

export async function loadPublishedProductNames(): Promise<SearchSuggestion[]> {
  const products = await prisma.product.findMany({
    where: { deletedAt: null, status: "PUBLISHED" },
    select: { slug: true, name: true, normalizedName: true },
  });
  return products.map((p) => ({
    ...p,
    normalizedName: p.normalizedName || normalizeProductSearchName(p.name),
  }));
}