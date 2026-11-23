import { normalizeSearchQuery } from "@/lib/search/normalize-query";
import { isFuzzySubstring } from "@/lib/search/fuzzy-match";

const LATIN_CHUNK = /[A-Za-z][A-Za-z0-9'’\-]*/g;

/**
 * English search haystacks without DB translations (Phase 6).
 * Uses URL slug tokens and any Latin segments in the stored name.
 */
export function englishProductSearchHaystacks(name: string, slug: string): string[] {
  const out = new Set<string>();
  const slugNorm = normalizeSearchQuery(slug.replace(/-/g, " "), "en");
  if (slugNorm.length >= 2) {
    out.add(slugNorm);
  }
  const latinChunks = name.match(LATIN_CHUNK) ?? [];
  if (latinChunks.length) {
    const joined = normalizeSearchQuery(latinChunks.join(" "), "en");
    if (joined.length >= 2) {
      out.add(joined);
    }
  }
  if (/[A-Za-z]/.test(name)) {
    const full = normalizeSearchQuery(name, "en");
    if (full.length >= 2) {
      out.add(full);
    }
  }
  return [...out];
}

export function englishHaystackText(name: string, slug: string): string {
  return englishProductSearchHaystacks(name, slug).join(" ");
}

export function matchesEnglishProductQuery(query: string, name: string, slug: string): boolean {
  const q = normalizeSearchQuery(query, "en");
  if (q.length < 2) {
    return false;
  }
  const stacks = englishProductSearchHaystacks(name, slug);
  return stacks.some((h) => h.includes(q) || isFuzzySubstring(q, h));
}