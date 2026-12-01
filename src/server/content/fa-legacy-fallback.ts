import type { ShopLocale } from "@/i18n/config";

/** Legacy base columns used when an FA translation row is absent (read-path safety). */
export type ProductLegacyColumns = {
  name: string;
  shortDescription?: string | null;
  description?: string | null;
  seoTitle?: string | null;
  seoDescription?: string | null;
  normalizedName?: string;
};

export type CategoryLegacyColumns = {
  name: string;
  description?: string | null;
  seoTitle?: string | null;
  seoDescription?: string | null;
};

export function syntheticProductFaRow(legacy: ProductLegacyColumns) {
  return syntheticProductPrimaryRow(legacy);
}

export function syntheticProductPrimaryRow(legacy: ProductLegacyColumns) {
  return {
    name: legacy.name,
    shortDescription: legacy.shortDescription ?? null,
    description: legacy.description ?? null,
    seoTitle: legacy.seoTitle ?? null,
    seoDescription: legacy.seoDescription ?? null,
    normalizedName: legacy.normalizedName?.trim() || legacy.name,
    slug: null as string | null,
  };
}

export function syntheticCategoryFaRow(legacy: CategoryLegacyColumns, categoryId: string) {
  return {
    categoryId,
    locale: "fa" as ShopLocale,
    name: legacy.name,
    description: legacy.description ?? null,
    seoTitle: legacy.seoTitle ?? null,
    seoDescription: legacy.seoDescription ?? null,
    slug: null as string | null,
  };
}