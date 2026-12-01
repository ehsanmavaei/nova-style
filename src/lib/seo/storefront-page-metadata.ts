import "server-only";

import type { Metadata } from "next";
import type { ShopLocale } from "@/i18n/config";
import { buildStorefrontMetadata } from "@/lib/seo/page-metadata";
import { getLocaleModeSnapshot } from "@/server/settings/locale-mode";

export async function buildStorefrontPageMetadata(
  locale: ShopLocale,
  unprefixedPath: string,
  partial: Parameters<typeof buildStorefrontMetadata>[2],
): Promise<Metadata> {
  const { enabled } = await getLocaleModeSnapshot();
  return buildStorefrontMetadata(locale, unprefixedPath, { ...partial, enabledLocales: enabled });
}