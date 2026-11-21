import { defineRouting } from "next-intl/routing";
import { DEFAULT_LOCALE, LOCALES, LOCALE_COOKIE } from "./config";

/** Storefront URLs always include /fa or /en. Admin and API stay unprefixed. */
export const routing = defineRouting({
  locales: [...LOCALES],
  defaultLocale: DEFAULT_LOCALE,
  localePrefix: "always",
  localeDetection: false,
  localeCookie: {
    name: LOCALE_COOKIE,
  },
});