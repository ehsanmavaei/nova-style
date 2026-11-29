import type { ShopLocale } from "@/i18n/config";
import { mergeLocalizedField, mergeLocalizedOptional } from "./merge-field";
import { resolveStorefrontSlug } from "./storefront-slug";

type LocaleRow = { locale: ShopLocale };

export function groupTranslationsByParent<T extends LocaleRow>(
  rows: T[],
  parentKey: keyof T,
  locale: ShopLocale,
): Map<string, { fa?: T; active?: T }> {
  const map = new Map<string, { fa?: T; active?: T }>();
  for (const row of rows) {
    const parentId = String(row[parentKey]);
    let bucket = map.get(parentId);
    if (!bucket) {
      bucket = {};
      map.set(parentId, bucket);
    }
    if (row.locale === "fa") {
      bucket.fa = row;
    } else if (row.locale === locale) {
      bucket.active = row;
    }
  }
  return map;
}

export function requireFaRow<T>(bucket: { fa?: T } | undefined, entity: string): T {
  if (!bucket?.fa) {
    throw new Error(`missing_fa_${entity}_translation`);
  }
  return bucket.fa;
}

export function mergedName(
  locale: ShopLocale,
  bucket: { fa?: { name: string }; active?: { name?: string | null } } | undefined,
  entity: string,
): string {
  const fa = requireFaRow(bucket, entity);
  return mergeLocalizedField(locale, fa.name, bucket?.active?.name);
}

export function mergedTextField(
  locale: ShopLocale,
  faValue: string | null | undefined,
  activeValue: string | null | undefined,
): string | null {
  return mergeLocalizedOptional(locale, faValue, activeValue);
}

export function mergedSlug(
  baseSlug: string,
  locale: ShopLocale,
  localeSlug: string | null | undefined,
): string {
  return resolveStorefrontSlug(baseSlug, locale, localeSlug);
}