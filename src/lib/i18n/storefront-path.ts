import { DEFAULT_LOCALE, isShopLocale, type ShopLocale } from "@/i18n/config";

const LOCALE_SEGMENT = /^\/(fa|en)(?=\/|$)/;

/** Paths that never get a locale prefix (admin, api, static assets). */
export function isNonLocalizedPath(path: string): boolean {
  return (
    path.startsWith("/admin") ||
    path.startsWith("/api") ||
    path.startsWith("/_next") ||
    path.startsWith("/fonts") ||
    path.startsWith("/uploads") ||
    path.startsWith("/images") ||
    path === "/favicon.ico" ||
    path === "/robots.txt" ||
    path === "/sitemap.xml" ||
    path === "/ui-kit" ||
    path.startsWith("/ui-kit/")
  );
}

export function stripLocalePrefix(pathname: string): { locale: ShopLocale | null; pathname: string } {
  const m = pathname.match(/^\/(fa|en)(\/.*)?$/);
  if (!m) {
    return { locale: null, pathname };
  }
  const locale = m[1];
  if (!isShopLocale(locale)) {
    return { locale: null, pathname };
  }
  const rest = m[2] ?? "/";
  return { locale, pathname: rest === "" ? "/" : rest };
}

export function localizeStorefrontPath(path: string, locale: ShopLocale): string {
  if (!path || path.startsWith("http://") || path.startsWith("https://") || path.startsWith("#")) {
    return path;
  }
  if (path.startsWith("?")) {
    return path;
  }
  const normalized = path.startsWith("/") ? path : `/${path}`;
  const queryIndex = normalized.indexOf("?");
  const pathOnly = queryIndex >= 0 ? normalized.slice(0, queryIndex) : normalized;
  const query = queryIndex >= 0 ? normalized.slice(queryIndex) : "";
  if (isNonLocalizedPath(pathOnly)) {
    return `${pathOnly}${query}`;
  }
  if (LOCALE_SEGMENT.test(pathOnly)) {
    const { pathname: withoutLocale } = stripLocalePrefix(pathOnly);
    const localized = withoutLocale === "/" ? `/${locale}` : `/${locale}${withoutLocale}`;
    return `${localized}${query}`;
  }
  if (pathOnly === "/") {
    return `/${locale}${query}`;
  }
  return `/${locale}${pathOnly}${query}`;
}

/** Whether this pathname is a legacy unprefixed storefront path (needs 308). */
export function isUnprefixedStorefrontPath(pathname: string): boolean {
  if (pathname === "/" || pathname === "") {
    return true;
  }
  if (LOCALE_SEGMENT.test(pathname)) {
    return false;
  }
  if (isNonLocalizedPath(pathname)) {
    return false;
  }
  return (
    pathname.startsWith("/p/") ||
    pathname.startsWith("/c/") ||
    pathname.startsWith("/brand/") ||
    pathname.startsWith("/page/") ||
    pathname.startsWith("/search") ||
    pathname.startsWith("/cart") ||
    pathname.startsWith("/checkout") ||
    pathname.startsWith("/account") ||
    pathname.startsWith("/login") ||
    pathname.startsWith("/faq")
  );
}

export function defaultLocalePath(locale: ShopLocale = DEFAULT_LOCALE): string {
  return `/${locale}`;
}