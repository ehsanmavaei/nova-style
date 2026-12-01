import type { ShopLocale } from "@/i18n/config";
import { mergeLocalizedField, mergeLocalizedOptional } from "./merge-field";
import { resolveStorefrontSlug } from "./storefront-slug";

type LocaleRow = { locale: ShopLocale };

export type TranslationBucket<T> = {
  primary?: T;
  active?: T;
  alternate?: T;
};

export function groupTranslationsByParent<T extends LocaleRow>(
  rows: T[],
  parentKey: keyof T,
  locale: ShopLocale,
  contentPrimary: ShopLocale = "fa",
): Map<string, TranslationBucket<T>> {
  const map = new Map<string, TranslationBucket<T>>();
  const alternateLocale: ShopLocale = contentPrimary === "fa" ? "en" : "fa";
  for (const row of rows) {
    const parentId = String(row[parentKey]);
    let bucket = map.get(parentId);
    if (!bucket) {
      bucket = {};
      map.set(parentId, bucket);
    }
    if (row.locale === contentPrimary) {
      bucket.primary = row;
    } else if (row.locale === locale) {
      bucket.active = row;
    } else if (row.locale === alternateLocale) {
      bucket.alternate = row;
    }
  }
  return map;
}

export function requirePrimaryRow<T>(
  bucket: TranslationBucket<T> | undefined,
  entity: string,
  contentPrimary: ShopLocale = "fa",
): T {
  if (bucket?.primary) {
    return bucket.primary;
  }
  if (bucket?.alternate) {
    return bucket.alternate;
  }
  throw new Error(`missing_${contentPrimary}_${entity}_translation`);
}

/** @deprecated use requirePrimaryRow */
export function requireFaRow<T>(bucket: TranslationBucket<T> | undefined, entity: string): T {
  return requirePrimaryRow(bucket, entity, "fa");
}

export function mergedName(
  locale: ShopLocale,
  bucket: TranslationBucket<{ name: string; slug?: string | null }> | undefined,
  entity: string,
  legacyName?: string | null,
  contentPrimary: ShopLocale = "fa",
): string {
  const merged = mergeLocalizedField(
    locale,
    contentPrimary,
    bucket?.primary?.name,
    bucket?.active?.name,
    bucket?.alternate?.name,
    legacyName,
  );
  if (!merged) {
    throw new Error(`missing_${contentPrimary}_${entity}_translation`);
  }
  return merged;
}

export function mergedTextField(
  locale: ShopLocale,
  contentPrimary: ShopLocale,
  primaryValue: string | null | undefined,
  localeValue: string | null | undefined,
  alternateValue?: string | null | undefined,
  legacyValue?: string | null | undefined,
): string | null {
  return mergeLocalizedOptional(
    locale,
    contentPrimary,
    primaryValue,
    localeValue,
    alternateValue,
    legacyValue,
  );
}

export function mergedSlug(
  baseSlug: string,
  locale: ShopLocale,
  localeSlug: string | null | undefined,
): string {
  return resolveStorefrontSlug(baseSlug, locale, localeSlug);
}