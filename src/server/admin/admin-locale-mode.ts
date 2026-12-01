import "server-only";

import type { ShopLocale } from "@/i18n/config";
import { type LocaleMode, isSingleLocaleMode } from "@/lib/i18n/locale-mode";
import { getLocaleModeSnapshot } from "@/server/settings/locale-mode";

export type AdminLocaleModeSnapshot = {
  mode: LocaleMode;
  contentLocale: ShopLocale;
  bilingual: boolean;
  enabled: readonly ShopLocale[];
};

export async function getAdminLocaleMode(): Promise<AdminLocaleModeSnapshot> {
  const { mode, primaryLocale, enabled } = await getLocaleModeSnapshot();
  return {
    mode,
    contentLocale: primaryLocale,
    bilingual: !isSingleLocaleMode(mode),
    enabled,
  };
}