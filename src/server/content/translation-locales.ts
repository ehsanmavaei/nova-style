import type { ShopLocale } from "@/i18n/config";

/** Locales to load for merge fallback (requested + primary + the other shop language). */
export function translationLocalesForQuery(locale: ShopLocale, contentPrimary: ShopLocale): ShopLocale[] {
  const other: ShopLocale = contentPrimary === "fa" ? "en" : "fa";
  return [...new Set<ShopLocale>([locale, contentPrimary, other])];
}

export function prismaTranslationWhere(locale: ShopLocale, contentPrimary: ShopLocale = "fa") {
  return { where: { locale: { in: translationLocalesForQuery(locale, contentPrimary) } } } as const;
}