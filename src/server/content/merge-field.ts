import type { ShopLocale } from "@/i18n/config";

function pickNonempty(...values: (string | null | undefined)[]): string {
  for (const v of values) {
    const s = (v ?? "").trim();
    if (s !== "") return s;
  }
  return "";
}

/** Per-field fallback: requested locale → primary locale → other translation → legacy column. */
export function mergeLocalizedField(
  locale: ShopLocale,
  contentPrimary: ShopLocale,
  primaryValue: string | null | undefined,
  localeValue: string | null | undefined,
  alternateValue?: string | null | undefined,
  legacyValue?: string | null | undefined,
): string {
  const requested = locale === contentPrimary ? primaryValue : localeValue;
  return pickNonempty(requested, localeValue, primaryValue, alternateValue, legacyValue);
}

export function mergeLocalizedOptional(
  locale: ShopLocale,
  contentPrimary: ShopLocale,
  primaryValue: string | null | undefined,
  localeValue: string | null | undefined,
  alternateValue?: string | null | undefined,
  legacyValue?: string | null | undefined,
): string | null {
  const merged = mergeLocalizedField(
    locale,
    contentPrimary,
    primaryValue,
    localeValue,
    alternateValue,
    legacyValue,
  );
  return merged === "" ? null : merged;
}