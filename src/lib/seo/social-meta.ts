import type { Metadata } from "next";
import type { ShopLocale } from "@/i18n/config";
import { LOCALES } from "@/i18n/config";
import { localizeStorefrontPath } from "@/lib/i18n/storefront-path";
import { appBaseUrl } from "@/lib/seo/app-url";

const OG_LOCALE: Record<ShopLocale, string> = {
  fa: "fa_IR",
  en: "en_US",
};

export function openGraphLocales(
  locale: ShopLocale,
  enabledLocales: readonly ShopLocale[] = LOCALES,
): { locale: string; alternateLocale?: string[] } {
  const alternateLocale =
    enabledLocales.length > 1
      ? enabledLocales.filter((l) => l !== locale).map((l) => OG_LOCALE[l])
      : undefined;
  return {
    locale: OG_LOCALE[locale],
    ...(alternateLocale && alternateLocale.length > 0 ? { alternateLocale } : {}),
  };
}

export function buildSocialMetadata(input: {
  locale: ShopLocale;
  canonicalUrl: string;
  title: string;
  description?: string;
  imageUrl?: string;
  enabledLocales?: readonly ShopLocale[];
}): Pick<Metadata, "openGraph" | "twitter"> {
  const { locale, canonicalUrl, title, description, imageUrl, enabledLocales } = input;
  const ogLocales = openGraphLocales(locale, enabledLocales);
  const images = imageUrl ? [{ url: imageUrl }] : undefined;
  return {
    openGraph: {
      type: "website",
      locale: ogLocales.locale,
      alternateLocale: ogLocales.alternateLocale,
      url: canonicalUrl,
      title,
      description,
      images,
      siteName: undefined,
    },
    twitter: {
      card: imageUrl ? "summary_large_image" : "summary",
      title,
      description,
      images: imageUrl ? [imageUrl] : undefined,
    },
  };
}

export function absoluteStorefrontUrl(locale: ShopLocale, unprefixedPath: string): string {
  const base = appBaseUrl();
  const path = unprefixedPath.startsWith("/") ? unprefixedPath : `/${unprefixedPath}`;
  return `${base}${localizeStorefrontPath(path, locale)}`;
}