import type { Metadata } from "next";
import type { ShopLocale } from "@/i18n/config";
import { localizeStorefrontPath } from "@/lib/i18n/storefront-path";
import { NOINDEX_ROBOTS, storefrontAlternates } from "@/lib/seo/alternates";
import { appBaseUrl } from "@/lib/seo/app-url";
import { absoluteStorefrontUrl, buildSocialMetadata } from "@/lib/seo/social-meta";
import type { ShopLocale as SlugLocale } from "@/i18n/config";

export function buildStorefrontMetadata(
  locale: ShopLocale,
  unprefixedPath: string,
  partial: Pick<Metadata, "title" | "description"> & {
    noindex?: boolean;
    hreflangLanguages?: Record<string, string>;
    ogImageUrl?: string;
    enabledLocales?: readonly SlugLocale[];
  },
): Metadata {
  const { noindex, hreflangLanguages, ogImageUrl, title, description, enabledLocales } = partial;
  const titleText = typeof title === "string" ? title : undefined;
  const canonicalPath = unprefixedPath.startsWith("/") ? unprefixedPath : `/${unprefixedPath}`;
  const canonicalUrl = absoluteStorefrontUrl(locale, canonicalPath);
  const social =
    titleText && !noindex
      ? buildSocialMetadata({
          locale,
          canonicalUrl,
          title: titleText,
          description: typeof description === "string" ? description : undefined,
          imageUrl: ogImageUrl,
          enabledLocales,
        })
      : {};
  return {
    title,
    description,
    ...(noindex ? { robots: NOINDEX_ROBOTS } : {}),
    alternates: noindex
      ? undefined
      : storefrontAlternates(
          locale,
          canonicalPath,
          appBaseUrl(),
          hreflangLanguages,
          enabledLocales,
        ),
    ...social,
  };
}

export function buildEntityHrefLanguages(
  pathsByLocale: Partial<Record<ShopLocale, string>>,
  enabledLocales?: readonly ShopLocale[],
): Record<string, string> {
  const base = appBaseUrl();
  const languages: Record<string, string> = {};
  const allowed = enabledLocales ?? (["fa", "en"] as const);
  for (const loc of allowed) {
    const path = pathsByLocale[loc];
    if (path) {
      languages[loc] = `${base}${localizeStorefrontPath(path, loc)}`;
    }
  }
  if (allowed.length > 1 && languages.fa) {
    languages["x-default"] = languages.fa;
  }
  return languages;
}