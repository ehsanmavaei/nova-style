import type { ShopLocale } from "@/i18n/config";
import { groupTranslationsByParent, mergedTextField, requireFaRow } from "./entity-merge";

type SettingsTranslation = {
  settingsId: number;
  locale: ShopLocale;
  storeName: string;
  address?: string | null;
  defaultSeoTitle?: string | null;
  defaultSeoDescription?: string | null;
  maintenanceMessage?: string | null;
};

export function mapStoreSettingsText<
  T extends {
    id: number;
    storeName: string;
    address: string | null;
    defaultSeoTitle: string | null;
    defaultSeoDescription: string | null;
    maintenanceMessage: string | null;
    translations: SettingsTranslation[];
  },
>(row: T, locale: ShopLocale) {
  const bucket = groupTranslationsByParent(
    row.translations.map((t) => ({ ...t, settingsId: row.id })),
    "settingsId",
    locale,
  ).get(String(row.id));
  const fa = requireFaRow(bucket, "store_settings");
  const active = locale === "fa" ? fa : bucket?.active;

  return {
    ...row,
    storeName: mergedTextField(locale, fa.storeName, active?.storeName) ?? row.storeName,
    address: mergedTextField(locale, fa.address, active?.address),
    defaultSeoTitle: mergedTextField(locale, fa.defaultSeoTitle, active?.defaultSeoTitle),
    defaultSeoDescription: mergedTextField(
      locale,
      fa.defaultSeoDescription,
      active?.defaultSeoDescription,
    ),
    maintenanceMessage: mergedTextField(locale, fa.maintenanceMessage, active?.maintenanceMessage),
  };
}