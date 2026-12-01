import type { ShopLocale } from "@/i18n/config";
import { englishHaystackText, matchesEnglishProductQuery } from "@/lib/search/english-haystack";
import { collatorLocale, normalizeSearchQuery } from "@/lib/search/normalize-query";
import { normalizeEnglishSearchName, normalizeProductSearchName } from "@/lib/persian/normalize-text";
import { isFuzzySubstring } from "@/lib/search/fuzzy-match";
import { prisma } from "@/server/db/prisma";
import { mapListingProduct, listingProductInclude } from "@/server/content/listing-product";
import { groupProductTranslations, localizeProductText } from "@/server/content/product";
import { translationLocalesForQuery } from "@/server/content/translation-locales";
import { getContentPrimaryLocale } from "@/server/settings/locale-mode";

export type SearchSuggestion = {
  productId: string;
  sharedSlug: string;
  slug: string;
  name: string;
  normalizedName: string;
  normalizedNameFa: string;
  normalizedNameEn: string;
};

function haystackForItem(item: SearchSuggestion, locale: ShopLocale): string {
  if (locale === "fa") {
    return item.normalizedNameFa;
  }
  return `${item.normalizedNameEn} ${englishHaystackText(item.name, item.slug)}`.trim();
}

function itemMatchesQuery(item: SearchSuggestion, query: string, locale: ShopLocale): boolean {
  const q = normalizeSearchQuery(query, locale);
  if (q.length < 2) {
    return false;
  }
  const primaryHaystack = haystackForItem(item, locale);
  if (primaryHaystack.includes(q) || isFuzzySubstring(q, primaryHaystack)) {
    return true;
  }
  if (locale === "en" && matchesEnglishProductQuery(query, item.name, item.slug)) {
    return true;
  }
  if (locale === "en") {
    const faHaystack = item.normalizedNameFa;
    if (faHaystack.includes(q) || isFuzzySubstring(q, faHaystack)) {
      return true;
    }
  }
  if (locale === "fa" && /[a-z]/i.test(query)) {
    const enHaystack = item.normalizedNameEn;
    if (enHaystack.includes(q.toLowerCase()) || isFuzzySubstring(q.toLowerCase(), enHaystack)) {
      return true;
    }
  }
  return false;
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
      if (!itemMatchesQuery(item, query, locale)) {
        return null;
      }
      const n = haystackForItem(item, locale);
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
  const contentPrimary = await getContentPrimaryLocale();
  const catalog = await loadPublishedProductNames(locale, contentPrimary);
  const matches = catalog.filter((p) => itemMatchesQuery(p, query, locale));
  const ordered = rankSearchSuggestions(q, matches, locale, matches.length);
  const total = ordered.length;
  const slice = ordered.slice((page - 1) * pageSize, page * pageSize);
  if (!slice.length) {
    return { items: [], total: 0, page, pageSize };
  }
  const rows = await prisma.product.findMany({
    where: { id: { in: slice.map((s) => s.productId) }, deletedAt: null, status: "PUBLISHED" },
    include: listingProductInclude(locale, contentPrimary),
  });
  const byId = new Map(rows.map((r) => [r.id, r]));
  const items = slice
    .map((s) => byId.get(s.productId))
    .filter((r): r is NonNullable<typeof r> => r != null)
    .map((raw) => mapListingProduct(raw, locale, contentPrimary));
  return { items, total, page, pageSize };
}

export async function loadPublishedProductNames(
  locale: ShopLocale,
  contentPrimary?: ShopLocale,
): Promise<SearchSuggestion[]> {
  const primary = contentPrimary ?? (await getContentPrimaryLocale());
  const products = await prisma.product.findMany({
    where: { deletedAt: null, status: "PUBLISHED" },
    select: {
      id: true,
      slug: true,
      name: true,
      shortDescription: true,
      description: true,
      seoTitle: true,
      seoDescription: true,
      normalizedName: true,
      translations: { where: { locale: { in: translationLocalesForQuery(locale, primary) } } },
    },
  });
  const out: SearchSuggestion[] = [];
  for (const p of products) {
    const grouped = groupProductTranslations(
      p.translations.map((t) => ({ ...t, productId: p.id })),
      locale,
      primary,
    );
    const bucket = grouped.get(p.id);
    const text = localizeProductText(p.slug, locale, bucket, p, primary);
    const faRow = p.translations.find((t) => t.locale === "fa");
    const enRow = p.translations.find((t) => t.locale === "en");
    const faName = faRow?.name ?? (primary === "fa" ? text.name : "");
    const enName = enRow?.name ?? (primary === "en" ? text.name : "");
    out.push({
      productId: p.id,
      sharedSlug: p.slug,
      slug: text.storefrontSlug,
      name: text.name,
      normalizedName:
        locale === "fa"
          ? faRow?.normalizedName || normalizeProductSearchName(faName || text.name)
          : enRow?.normalizedName ||
            normalizeEnglishSearchName(enName || faName || text.name),
      normalizedNameFa: faRow?.normalizedName || normalizeProductSearchName(faName || text.name),
      normalizedNameEn: enRow?.normalizedName || normalizeEnglishSearchName(enName || faName || text.name),
    });
  }
  return out;
}