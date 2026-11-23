import { setRequestLocale } from "next-intl/server";
import { isShopLocale, type ShopLocale } from "@/i18n/config";
import { getMessagesForLocale } from "@/lib/i18n/messages";
import { enterRequestI18n } from "@/lib/i18n/request-store";

export function localeFromParam(raw: string | undefined): ShopLocale {
  return isShopLocale(raw) ? raw : "fa";
}

/** Bind server `t()` / formatting from `[locale]` URL segment (single source of truth). */
export function bindRequestI18nFromParam(raw: string | undefined): ShopLocale {
  const locale = localeFromParam(raw);
  setRequestLocale(locale);
  enterRequestI18n({ locale, messages: getMessagesForLocale(locale) });
  return locale;
}