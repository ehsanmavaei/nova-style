import type { Metadata } from "next";
import type { ShopLocale } from "@/i18n/config";
import { localizeStorefrontPath } from "@/lib/i18n/storefront-path";
import { NOINDEX_ROBOTS, storefrontAlternates } from "@/lib/seo/alternates";
import { appBaseUrl } from "@/lib/seo/app-url";
import { absoluteStorefrontUrl, buildSocialMetadata } from "@/lib/seo/social-meta";

export function buildStorefrontMetadata(
  locale: ShopLocale,
  unprefixedPath: string,
  partial: Pick<Metadata, "title" | "description"> & {
    noindex?: boolean;
    hreflangLanguages?: Record<string, string>;
    ogImageUrl?: string;
  },
): Metadata {
  const { noindex, hreflangLanguages, ogImageUrl, title, description } = partial;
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
        })
      : {};
  return {
    title,
    description,
    ...(noindex ? { robots: NOINDEX_ROBOTS } : {}),
    alternates: noindex
      ? undefined
      : storefrontAlternates(locale, canonicalPath, appBaseUrl(), hreflangLanguages),
    ...social,
  };
}

export function buildEntityHrefLanguages(pathsByLocale: Partial<Record<ShopLocale, string>>): Record<string, string> {
  const base = appBaseUrl();
  const languages: Record<string, string> = {};
  for (const [loc, path] of Object.entries(pathsByLocale)) {
    if (path && (loc === "fa" || loc === "en")) {
      languages[loc] = `${base}${localizeStorefrontPath(path, loc)}`;
    }
  }
  if (languages.fa) languages["x-default"] = languages.fa;
  return languages;
}