import type { ShopLocale } from "@/i18n/config";
import { LOCALES } from "@/i18n/config";
import { resolveStorefrontSlug } from "@/server/content/storefront-slug";

type SlugTranslation = { locale: string; slug: string | null };

export function entityPrefix(kind: "product" | "category" | "brand" | "page"): string {
  switch (kind) {
    case "product":
      return "/p/";
    case "category":
      return "/c/";
    case "brand":
      return "/brand/";
    case "page":
      return "/page/";
  }
}

export function storefrontEntityPath(
  kind: "product" | "category" | "brand" | "page",
  baseSlug: string,
  translations: SlugTranslation[],
  locale: ShopLocale,
): string {
  const row = translations.find((t) => t.locale === locale);
  const slug = resolveStorefrontSlug(baseSlug, locale, row?.slug ?? null);
  return `${entityPrefix(kind)}${slug}`;
}

export function pathsPerLocale(
  kind: "product" | "category" | "brand" | "page",
  baseSlug: string,
  translations: SlugTranslation[],
): Record<ShopLocale, string> {
  const paths = {} as Record<ShopLocale, string>;
  for (const locale of LOCALES) {
    paths[locale] = storefrontEntityPath(kind, baseSlug, translations, locale);
  }
  return paths;
}