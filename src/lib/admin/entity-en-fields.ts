import { enCompleteness, type EnCompletenessStatus } from "@/lib/admin/localized-content";

export const PRODUCT_EN_KEYS = [
  "name",
  "shortDescription",
  "description",
  "seoTitle",
  "seoDescription",
  "slug",
] as const;

export const CATEGORY_EN_KEYS = ["name", "description", "seoTitle", "seoDescription", "slug"] as const;
export const BRAND_EN_KEYS = CATEGORY_EN_KEYS;
export const BANNER_EN_KEYS = ["title", "subtitle", "ctaLabel"] as const;
export const PAGE_EN_KEYS = ["title", "body", "seoTitle", "seoDescription", "slug"] as const;
export const FAQ_EN_KEYS = ["question", "answer"] as const;

export function translationEnStatus(
  row: Record<string, string | null | undefined> | null | undefined,
  keys: readonly string[],
): EnCompletenessStatus {
  if (!row) return "missing";
  return enCompleteness(row, keys).status;
}