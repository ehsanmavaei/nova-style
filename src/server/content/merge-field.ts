import type { ShopLocale } from "@/i18n/config";

/** Per-field fallback: active locale, then FA. Empty string counts as missing for EN. */
export function mergeLocalizedField(
  locale: ShopLocale,
  faValue: string | null | undefined,
  localeValue: string | null | undefined,
): string {
  const fa = faValue ?? "";
  if (locale === "fa") {
    const primary = localeValue ?? "";
    return primary !== "" ? primary : fa;
  }
  const primary = localeValue ?? "";
  return primary !== "" ? primary : fa;
}

export function mergeLocalizedOptional(
  locale: ShopLocale,
  faValue: string | null | undefined,
  localeValue: string | null | undefined,
): string | null {
  const merged = mergeLocalizedField(locale, faValue, localeValue);
  return merged === "" ? null : merged;
}