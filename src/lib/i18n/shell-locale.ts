import "server-only";

import { headers } from "next/headers";
import { DEFAULT_LOCALE, isShopLocale, type ShopLocale } from "@/i18n/config";
import { resolveAdminLocale } from "@/lib/i18n/resolve-admin-locale";

function localeFromPathname(pathname: string): ShopLocale | null {
  const m = pathname.match(/^\/(fa|en)(\/|$)/);
  const loc = m?.[1];
  return isShopLocale(loc) ? loc : null;
}

/** HTML shell locale for document `lang`/`dir`/fonts (storefront from URL header; admin from admin resolver). */
export async function resolveShellLocale(): Promise<ShopLocale> {
  try {
    const h = await headers();
    const pathLocale = localeFromPathname(h.get("x-pathname") ?? "");
    if (pathLocale) {
      return pathLocale;
    }
    const fromHeader = h.get("x-shop-locale");
    if (isShopLocale(fromHeader)) {
      return fromHeader;
    }
    const pathname = h.get("x-pathname") ?? "";
    if (pathname.startsWith("/admin")) {
      return resolveAdminLocale();
    }
  } catch {
    /* outside request scope */
  }
  return DEFAULT_LOCALE;
}