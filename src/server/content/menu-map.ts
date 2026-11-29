import type { ShopLocale } from "@/i18n/config";
import { groupTranslationsByParent, mergedTextField, requireFaRow } from "./entity-merge";

type MenuItemTranslation = {
  menuItemId: string;
  locale: ShopLocale;
  label: string;
};

export function localizedMenuItemLabel(
  row: { id: string; label: string; translations: MenuItemTranslation[] },
  locale: ShopLocale,
): string {
  const bucket = groupTranslationsByParent(
    row.translations.map((t) => ({ ...t, menuItemId: row.id })),
    "menuItemId",
    locale,
  ).get(row.id);
  const fa = requireFaRow(bucket, "menu_item");
  return mergedTextField(locale, fa.label, bucket?.active?.label) ?? row.label;
}