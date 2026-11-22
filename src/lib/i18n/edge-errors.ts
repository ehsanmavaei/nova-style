import { DEFAULT_LOCALE, isShopLocale, type ShopLocale } from "@/i18n/config";

const FORBIDDEN: Record<ShopLocale, string> = {
  fa: "درخواست مجاز نیست.",
  en: "This request is not allowed.",
};

export function edgeErrorMessage(key: "forbidden", cookieLocale: string | undefined): string {
  const locale = isShopLocale(cookieLocale) ? cookieLocale : DEFAULT_LOCALE;
  if (key === "forbidden") {
    return FORBIDDEN[locale];
  }
  return FORBIDDEN[locale];
}