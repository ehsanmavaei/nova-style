import type { ShopLocale } from "@/i18n/config";
import { normalizeProductSearchName } from "@/lib/persian/normalize-text";

/** Normalize storefront search text for the active locale. */
export function normalizeSearchQuery(query: string, locale: ShopLocale): string {
  const trimmed = query.trim();
  if (locale === "fa") {
    return normalizeProductSearchName(trimmed);
  }
  return trimmed
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ");
}

/** Collator locale tag for name sorting in listings. */
export function collatorLocale(locale: ShopLocale): string {
  return locale === "fa" ? "fa" : "en";
}