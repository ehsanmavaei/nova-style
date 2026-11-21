import type { Metadata } from "next";
import type { ShopLocale } from "@/i18n/config";
import { LOCALES } from "@/i18n/config";
import { localizeStorefrontPath } from "@/lib/i18n/storefront-path";

export function storefrontAlternates(
  locale: ShopLocale,
  pathnameWithoutLocale: string,
  baseUrl: string,
): Metadata["alternates"] {
  const base = baseUrl.replace(/\/$/, "");
  const path = pathnameWithoutLocale.startsWith("/") ? pathnameWithoutLocale : `/${pathnameWithoutLocale}`;
  const languages: Record<string, string> = {};
  for (const loc of LOCALES) {
    languages[loc] = `${base}${localizeStorefrontPath(path, loc)}`;
  }
  languages["x-default"] = `${base}${localizeStorefrontPath(path, "fa")}`;

  return {
    canonical: `${base}${localizeStorefrontPath(path, locale)}`,
    languages,
  };
}

export const NOINDEX_ROBOTS: Metadata["robots"] = {
  index: false,
  follow: false,
};