import type { ShopLocale } from "@prisma/client";

type Row = { locale: ShopLocale } & Record<string, string | null | undefined>;

export function pickTranslationFields<T extends Row>(
  rows: T[] | undefined,
  locale: ShopLocale,
  keys: readonly string[],
): Record<string, string> {
  const row = rows?.find((r) => r.locale === locale);
  const out: Record<string, string> = {};
  for (const k of keys) {
    out[k] = (row?.[k] as string | null | undefined) ?? "";
  }
  return out;
}