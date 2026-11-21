import "server-only";

import type { ShopLocale } from "@/i18n/config";
import { redirectStorefront } from "@/lib/i18n/server-redirect";
import { resolveSlugRedirect } from "@/server/catalog/slug-redirect";

/** If DB has a SlugRedirect for this unprefixed storefront path, 308 to the new path in the same locale. */
export async function maybeRedirectSlug(pathWithoutLocale: string, locale: ShopLocale): Promise<void> {
  const to = await resolveSlugRedirect(pathWithoutLocale);
  if (to) {
    await redirectStorefront(to, locale);
  }
}