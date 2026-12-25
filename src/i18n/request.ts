import { headers } from "next/headers";
import { getRequestConfig } from "next-intl/server";
import { DEFAULT_LOCALE, type ShopLocale } from "@/i18n/config";
import { getMessagesForLocale } from "@/lib/i18n/messages";
import { localeFromRequestHints } from "@/lib/i18n/request-locale";
import { enterRequestI18n } from "@/lib/i18n/request-store";
import { resolveAdminLocale } from "@/lib/i18n/resolve-admin-locale";
import { resolveLocale } from "@/lib/i18n/resolve-locale";

/**
 * next-intl often leaves `requestLocale` undefined for this app's middleware setup.
 * Falling back to Farsi there made `/en` render Farsi chrome and `/fa` links.
 */
async function resolveRequestLocale(requestLocale: string | undefined): Promise<ShopLocale> {
  try {
    const h = await headers();
    const hinted = localeFromRequestHints({
      requestLocale,
      pathname: h.get("x-pathname"),
      headerLocale: h.get("x-shop-locale"),
    });
    if (hinted) {
      return hinted;
    }
    const pathname = h.get("x-pathname") ?? "";
    if (pathname.startsWith("/admin")) {
      return resolveAdminLocale();
    }
    return resolveLocale();
  } catch {
    return localeFromRequestHints({ requestLocale }) ?? DEFAULT_LOCALE;
  }
}

export default getRequestConfig(async ({ requestLocale }) => {
  const locale = await resolveRequestLocale(await requestLocale);
  const messages = getMessagesForLocale(locale);
  enterRequestI18n({ locale, messages });
  return { locale, messages };
});
