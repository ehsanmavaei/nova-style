import type { ProductTranslation, ShopLocale } from "@prisma/client";
import { type ProductLegacyColumns, syntheticProductFaRow } from "./fa-legacy-fallback";
import { mergeLocalizedField, mergeLocalizedOptional } from "./merge-field";
import { resolveStorefrontSlug } from "./storefront-slug";

export type { ProductLegacyColumns };

type FaEnTranslations = {
  fa?: Pick<
    ProductTranslation,
    | "name"
    | "shortDescription"
    | "description"
    | "seoTitle"
    | "seoDescription"
    | "normalizedName"
    | "slug"
  >;
  active?: Pick<
    ProductTranslation,
    | "name"
    | "shortDescription"
    | "description"
    | "seoTitle"
    | "seoDescription"
    | "normalizedName"
    | "slug"
  >;
};

export function groupProductTranslations(
  rows: Array<{ productId: string; locale: ShopLocale } & NonNullable<FaEnTranslations["fa"]>>,
  locale: ShopLocale,
): Map<string, FaEnTranslations> {
  const map = new Map<string, FaEnTranslations>();
  for (const row of rows) {
    let entry = map.get(row.productId);
    if (!entry) {
      entry = {};
      map.set(row.productId, entry);
    }
    if (row.locale === "fa") {
      entry.fa = row;
    } else if (row.locale === locale) {
      entry.active = row;
    }
  }
  return map;
}

export type LocalizedProductText = {
  name: string;
  shortDescription: string | null;
  description: string | null;
  seoTitle: string | null;
  seoDescription: string | null;
  normalizedName: string;
  storefrontSlug: string;
};

export function localizeProductText(
  baseSlug: string,
  locale: ShopLocale,
  grouped: FaEnTranslations | undefined,
  legacy?: ProductLegacyColumns,
): LocalizedProductText {
  const fa = grouped?.fa ?? (legacy ? syntheticProductFaRow(legacy) : undefined);
  if (!fa) {
    throw new Error("missing_fa_product_translation");
  }
  const active = locale === "fa" ? fa : grouped?.active;
  return {
    name: mergeLocalizedField(locale, fa.name, active?.name),
    shortDescription: mergeLocalizedOptional(locale, fa.shortDescription, active?.shortDescription),
    description: mergeLocalizedOptional(locale, fa.description, active?.description),
    seoTitle: mergeLocalizedOptional(locale, fa.seoTitle, active?.seoTitle),
    seoDescription: mergeLocalizedOptional(locale, fa.seoDescription, active?.seoDescription),
    normalizedName: mergeLocalizedField(locale, fa.normalizedName, active?.normalizedName),
    storefrontSlug: resolveStorefrontSlug(baseSlug, locale, active?.slug),
  };
}