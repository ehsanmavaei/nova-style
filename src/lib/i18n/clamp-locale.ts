import type { ShopLocale } from "@/i18n/config";
import { type LocaleMode, isLocaleEnabledInMode, primaryLocaleForMode } from "@/lib/i18n/locale-mode";

/** If locale is disabled for this store mode, return the primary locale. */
export function clampLocaleForMode(
  locale: ShopLocale,
  mode: LocaleMode,
  storeDefaultLocale: ShopLocale,
): ShopLocale {
  if (isLocaleEnabledInMode(mode, locale)) {
    return locale;
  }
  return primaryLocaleForMode(mode, storeDefaultLocale);
}