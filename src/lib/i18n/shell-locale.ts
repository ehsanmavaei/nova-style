import "server-only";

import { headers } from "next/headers";
import { DEFAULT_LOCALE, isShopLocale, type ShopLocale } from "@/i18n/config";

/** HTML shell locale: URL path via middleware header only (never cookies). */
export async function resolveShellLocale(): Promise<ShopLocale> {
  try {
    const h = await headers();
    const fromHeader = h.get("x-shop-locale");
    if (isShopLocale(fromHeader)) {
      return fromHeader;
    }
  } catch {
    /* outside request scope */
  }
  return DEFAULT_LOCALE;
}