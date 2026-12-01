import type { Metadata } from "next";
import type { ShopLocale } from "@/i18n/config";
import { LOCALES } from "@/i18n/config";
import { localizeStorefrontPath } from "@/lib/i18n/storefront-path";

export function storefrontAlternates(
  locale: ShopLocale,
  pathnameWithoutLocale: string,
  baseUrl: string,
  languagesOverride?: Record<string, string>,
  enabledLocales: readonly ShopLocale[] = LOCALES,
): Metadata["alternates"] {
  const base = baseUrl.replace(/\/$/, "");
  const path = pathnameWithoutLocale.startsWith("/") ? pathnameWithoutLocale : `/${pathnameWithoutLocale}`;
  const languages: Record<string, string> = languagesOverride
    ? { ...languagesOverride }
    : (() => {
        const map: Record<string, string> = {};
        for (const loc of enabledLocales) {
          map[loc] = `${base}${localizeStorefrontPath(path, loc)}`;
        }
        return map;
      })();
  if (enabledLocales.length > 1 && !languages["x-default"] && languages.fa) {
    languages["x-default"] = languages.fa;
  }

  return {
    canonical: `${base}${localizeStorefrontPath(path, locale)}`,
    languages: Object.keys(languages).length > 0 ? languages : undefined,
  };
}

export const NOINDEX_ROBOTS: Metadata["robots"] = {
  index: false,
  follow: false,
};