export const LOCALES = ["fa", "en"] as const;
export type ShopLocale = (typeof LOCALES)[number];

export const DEFAULT_LOCALE: ShopLocale = "fa";
export const LOCALE_COOKIE = "NEXT_LOCALE";

export function isShopLocale(value: string | null | undefined): value is ShopLocale {
  return value === "fa" || value === "en";
}

export function textDirection(locale: ShopLocale): "rtl" | "ltr" {
  return locale === "fa" ? "rtl" : "ltr";
}