import { defineRouting } from "next-intl/routing";
import { DEFAULT_LOCALE, LOCALES, LOCALE_COOKIE } from "./config";

/** Phase 1: no URL prefix; locale from cookie. Phase 2 switches to `as-needed` or `always`. */
export const routing = defineRouting({
  locales: [...LOCALES],
  defaultLocale: DEFAULT_LOCALE,
  localePrefix: "never",
  localeDetection: false,
  localeCookie: {
    name: LOCALE_COOKIE,
  },
});