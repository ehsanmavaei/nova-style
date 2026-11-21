import type { Metadata } from "next";
import type { ShopLocale } from "@/i18n/config";
import { NOINDEX_ROBOTS, storefrontAlternates } from "@/lib/seo/alternates";
import { appBaseUrl } from "@/lib/seo/app-url";

export function buildStorefrontMetadata(
  locale: ShopLocale,
  unprefixedPath: string,
  partial: Pick<Metadata, "title" | "description"> & { noindex?: boolean },
): Metadata {
  const { noindex, ...rest } = partial;
  return {
    ...rest,
    ...(noindex ? { robots: NOINDEX_ROBOTS } : {}),
    alternates: noindex ? undefined : storefrontAlternates(locale, unprefixedPath, appBaseUrl()),
  };
}