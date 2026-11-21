import "server-only";

import { redirect } from "next/navigation";
import type { ShopLocale } from "@/i18n/config";
import { localizeStorefrontPath } from "@/lib/i18n/storefront-path";
import { resolveLocale } from "@/lib/i18n/resolve-locale";

export async function redirectStorefront(path: string, locale?: ShopLocale): Promise<never> {
  const loc = locale ?? (await resolveLocale());
  redirect(localizeStorefrontPath(path, loc));
}