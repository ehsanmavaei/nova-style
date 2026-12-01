import type { ShopLocale } from "@/i18n/config";
import { groupTranslationsByParent, mergedTextField } from "./entity-merge";

type MenuItemTranslation = {
  menuItemId: string;
  locale: ShopLocale;
  label: string;
};

export function localizedMenuItemLabel(
  row: { id: string; label: string; translations: MenuItemTranslation[] },
  locale: ShopLocale,
  contentPrimary: ShopLocale = "fa",
): string {
  const bucket = groupTranslationsByParent(
    row.translations.map((t) => ({ ...t, menuItemId: row.id })),
    "menuItemId",
    locale,
    contentPrimary,
  ).get(row.id);
  return (
    mergedTextField(
      locale,
      contentPrimary,
      bucket?.primary?.label,
      bucket?.active?.label,
      bucket?.alternate?.label,
      row.label,
    ) ?? row.label
  );
}