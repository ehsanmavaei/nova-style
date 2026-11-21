import type { ShopLocale } from "@/i18n/config";
import { fallbackLocale, getMessagesForLocale, type Messages } from "@/lib/i18n/messages";

export function interpolate(
  raw: string,
  vars?: Record<string, string | number>,
): string {
  if (!vars) {
    return raw;
  }
  return raw.replace(/\{(\w+)\}/g, (_, name: string) =>
    vars[name] !== undefined ? String(vars[name]) : `{${name}}`,
  );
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

export function translateWithMessages(
  messages: Messages,
  locale: ShopLocale,
  key: string,
  vars?: Record<string, string | number>,
): string {
  const raw = getByPath(messages as unknown, key) ?? fallbackLocale(locale, key) ?? key;
  return interpolate(raw, vars);
}

export function translateForLocale(
  locale: ShopLocale,
  key: string,
  vars?: Record<string, string | number>,
): string {
  return translateWithMessages(getMessagesForLocale(locale), locale, key, vars);
}