import type { ShopLocale } from "@/i18n/config";
import { localizeStorefrontPath } from "@/lib/i18n/storefront-path";
import {
  localeFromCookieHeader,
  resolveCheckoutLocaleForCustomer,
  resolveLocaleFromRequest,
} from "@/lib/i18n/resolve-locale";

export async function localizePaymentRedirect(
  unprefixedPathWithQuery: string,
  opts: { customerId?: string | null; cookieHeader?: string | null },
): Promise<string> {
  let locale: ShopLocale;
  if (opts.customerId) {
    locale = await resolveCheckoutLocaleForCustomer(opts.customerId);
  } else {
    const fromCookie = localeFromCookieHeader(opts.cookieHeader);
    if (fromCookie) {
      locale = fromCookie;
    } else {
      locale = await resolveLocaleFromRequest(
        new Request("http://localhost/", {
          headers: opts.cookieHeader ? { cookie: opts.cookieHeader } : undefined,
        }),
      );
    }
  }
  const q = unprefixedPathWithQuery.indexOf("?");
  const path = q === -1 ? unprefixedPathWithQuery : unprefixedPathWithQuery.slice(0, q);
  const query = q === -1 ? "" : unprefixedPathWithQuery.slice(q);
  return `${localizeStorefrontPath(path, locale)}${query}`;
}