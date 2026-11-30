import type { ShopLocale } from "@/i18n/config";
import { absoluteStorefrontUrl } from "@/lib/seo/social-meta";

export function schemaInLanguage(locale: ShopLocale): string {
  return locale === "en" ? "en" : "fa";
}

/** Toman → IRR (×10) for schema.org priceCurrency IRR */
export function tomanToIrrPrice(toman: number): number {
  return toman * 10;
}

export function breadcrumbJsonLd(
  locale: ShopLocale,
  items: { name: string; href?: string }[],
): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      ...(item.href ? { item: absoluteStorefrontUrl(locale, item.href) } : {}),
    })),
  };
}

export function productJsonLd(input: {
  locale: ShopLocale;
  name: string;
  description?: string | null;
  slug: string;
  imageUrl?: string;
  unitPriceToman: number;
  inStock: boolean;
}): Record<string, unknown> {
  const url = absoluteStorefrontUrl(input.locale, `/p/${input.slug}`);
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: input.name,
    description: input.description ?? undefined,
    image: input.imageUrl,
    url,
    inLanguage: schemaInLanguage(input.locale),
    offers: {
      "@type": "Offer",
      url,
      priceCurrency: "IRR",
      price: tomanToIrrPrice(input.unitPriceToman),
      availability: input.inStock ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
    },
  };
}

export function organizationJsonLd(input: {
  locale: ShopLocale;
  name: string;
  url: string;
  description?: string | null;
}): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: input.name,
    url: input.url,
    description: input.description ?? undefined,
    inLanguage: schemaInLanguage(input.locale),
  };
}

export function webSiteJsonLd(input: { locale: ShopLocale; name: string; url: string }): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: input.name,
    url: input.url,
    inLanguage: schemaInLanguage(input.locale),
  };
}