import { isShopLocale, type ShopLocale } from "@/i18n/config";

export function localeFromPathname(pathname: string | null | undefined): ShopLocale | null {
  if (!pathname) return null;
  const match = pathname.match(/^\/(fa|en)(\/|$)/);
  const locale = match?.[1];
  return isShopLocale(locale) ? locale : null;
}

/** URL locale wins over a missing next-intl request locale. */
export function localeFromRequestHints(input: {
  requestLocale?: string | null;
  pathname?: string | null;
  headerLocale?: string | null;
}): ShopLocale | null {
  const pathLocale = localeFromPathname(input.pathname);
  if (pathLocale) return pathLocale;
  if (isShopLocale(input.requestLocale)) return input.requestLocale;
  if (isShopLocale(input.headerLocale)) return input.headerLocale;
  return null;
}
