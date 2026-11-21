import { isShopLocale, type ShopLocale } from "@/i18n/config";

export function localeFromParam(raw: string | undefined): ShopLocale {
  return isShopLocale(raw) ? raw : "fa";
}