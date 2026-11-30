import type { ShopLocale } from "@prisma/client";
import { pickTranslationFields } from "@/lib/admin/entity-translations";

type TranslationRow = { locale: ShopLocale | string } & Record<string, string | null | undefined>;

export function enFieldsFromRows(
  rows: TranslationRow[] | undefined,
  keys: readonly string[],
): Record<string, string> {
  return pickTranslationFields(rows as Parameters<typeof pickTranslationFields>[0], "en", keys);
}