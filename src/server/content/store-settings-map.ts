import type { ShopLocale } from "@/i18n/config";
import { groupTranslationsByParent, mergedTextField } from "./entity-merge";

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
>(row: T, locale: ShopLocale, contentPrimary: ShopLocale = "fa") {
  const bucket = groupTranslationsByParent(
    row.translations.map((t) => ({ ...t, settingsId: row.id })),
    "settingsId",
    locale,
    contentPrimary,
  ).get(String(row.id));

  return {
    ...row,
    storeName:
      mergedTextField(
        locale,
        contentPrimary,
        bucket?.primary?.storeName,
        bucket?.active?.storeName,
        bucket?.alternate?.storeName,
        row.storeName,
      ) ?? row.storeName,
    address: mergedTextField(
      locale,
      contentPrimary,
      bucket?.primary?.address,
      bucket?.active?.address,
      bucket?.alternate?.address,
      row.address,
    ),
    defaultSeoTitle: mergedTextField(
      locale,
      contentPrimary,
      bucket?.primary?.defaultSeoTitle,
      bucket?.active?.defaultSeoTitle,
      bucket?.alternate?.defaultSeoTitle,
      row.defaultSeoTitle,
    ),
    defaultSeoDescription: mergedTextField(
      locale,
      contentPrimary,
      bucket?.primary?.defaultSeoDescription,
      bucket?.active?.defaultSeoDescription,
      bucket?.alternate?.defaultSeoDescription,
      row.defaultSeoDescription,
    ),
    maintenanceMessage: mergedTextField(
      locale,
      contentPrimary,
      bucket?.primary?.maintenanceMessage,
      bucket?.active?.maintenanceMessage,
      bucket?.alternate?.maintenanceMessage,
      row.maintenanceMessage,
    ),
  };
}