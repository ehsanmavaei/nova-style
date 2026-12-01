import type { ProductTranslation, ShopLocale } from "@prisma/client";
import { type ProductLegacyColumns, syntheticProductPrimaryRow } from "./fa-legacy-fallback";
import { mergeLocalizedField, mergeLocalizedOptional } from "./merge-field";
import { resolveStorefrontSlug } from "./storefront-slug";

export type { ProductLegacyColumns };

type PrimaryTranslations = {
  primary?: Pick<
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
  alternate?: Pick<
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
  rows: Array<{ productId: string; locale: ShopLocale } & NonNullable<PrimaryTranslations["primary"]>>,
  locale: ShopLocale,
  contentPrimary: ShopLocale = "fa",
): Map<string, PrimaryTranslations> {
  const map = new Map<string, PrimaryTranslations>();
  const alternateLocale: ShopLocale = contentPrimary === "fa" ? "en" : "fa";
  for (const row of rows) {
    let entry = map.get(row.productId);
    if (!entry) {
      entry = {};
      map.set(row.productId, entry);
    }
    if (row.locale === contentPrimary) {
      entry.primary = row;
    } else if (row.locale === locale) {
      entry.active = row;
    } else if (row.locale === alternateLocale) {
      entry.alternate = row;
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
  grouped: PrimaryTranslations | undefined,
  legacy?: ProductLegacyColumns,
  contentPrimary: ShopLocale = "fa",
): LocalizedProductText {
  const primary =
    grouped?.primary ??
    grouped?.alternate ??
    (legacy ? syntheticProductPrimaryRow(legacy) : undefined);
  if (!primary && !legacy) {
    throw new Error(`missing_${contentPrimary}_product_translation`);
  }
  const active = locale === contentPrimary ? primary : grouped?.active;
  return {
    name: mergeLocalizedField(
      locale,
      contentPrimary,
      primary?.name,
      active?.name,
      grouped?.alternate?.name,
      legacy?.name,
    ),
    shortDescription: mergeLocalizedOptional(
      locale,
      contentPrimary,
      primary?.shortDescription,
      active?.shortDescription,
      grouped?.alternate?.shortDescription,
      legacy?.shortDescription,
    ),
    description: mergeLocalizedOptional(
      locale,
      contentPrimary,
      primary?.description,
      active?.description,
      grouped?.alternate?.description,
      legacy?.description,
    ),
    seoTitle: mergeLocalizedOptional(
      locale,
      contentPrimary,
      primary?.seoTitle,
      active?.seoTitle,
      grouped?.alternate?.seoTitle,
      legacy?.seoTitle,
    ),
    seoDescription: mergeLocalizedOptional(
      locale,
      contentPrimary,
      primary?.seoDescription,
      active?.seoDescription,
      grouped?.alternate?.seoDescription,
      legacy?.seoDescription,
    ),
    normalizedName: mergeLocalizedField(
      locale,
      contentPrimary,
      primary?.normalizedName,
      active?.normalizedName,
      grouped?.alternate?.normalizedName,
      legacy?.normalizedName ?? legacy?.name,
    ),
    storefrontSlug: resolveStorefrontSlug(baseSlug, locale, active?.slug),
  };
}