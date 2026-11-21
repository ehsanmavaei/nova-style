import fa from "../../../messages/fa.json";
import en from "../../../messages/en.json";
import type { ShopLocale } from "@/i18n/config";

export type Messages = typeof fa;

const catalogs: Record<ShopLocale, Messages> = { fa, en };

export function getMessagesForLocale(locale: ShopLocale): Messages {
  return catalogs[locale] ?? fa;
}

export function fallbackLocale(locale: ShopLocale, key: string): string | undefined {
  if (locale === "fa") {
    return undefined;
  }
  return getByPath(fa as unknown, key);
}

function getByPath(obj: unknown, path: string): string | undefined {
  const parts = path.split(".");
  let cur: unknown = obj;
  for (const p of parts) {
    if (cur === null || cur === undefined || typeof cur !== "object") {
      return undefined;
    }
    cur = (cur as Record<string, unknown>)[p];
  }
  return typeof cur === "string" ? cur : undefined;
}