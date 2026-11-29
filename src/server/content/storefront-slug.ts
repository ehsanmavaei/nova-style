import type { ShopLocale } from "@/i18n/config";

/** URL slug: locale override → shared base slug */
export function resolveStorefrontSlug(
  baseSlug: string,
  locale: ShopLocale,
  localeSlug: string | null | undefined,
): string {
  if (locale !== "fa" && localeSlug && localeSlug.trim() !== "") {
    return localeSlug.trim();
  }
  return baseSlug;
}