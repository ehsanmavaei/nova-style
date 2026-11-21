import type { ShopLocale } from "@/i18n/config";
import { DEFAULT_LOCALE } from "@/i18n/config";
import { getClientI18nContext, type I18nRequestContext } from "@/lib/i18n/client-store";

let readServerContext: (() => I18nRequestContext | undefined) | null = null;

/** Called from server-only request-store at module init. */
export function registerServerI18nReader(fn: () => I18nRequestContext | undefined): void {
  readServerContext = fn;
}

export function getI18nContext(): I18nRequestContext | undefined {
  if (typeof window !== "undefined") {
    return getClientI18nContext();
  }
  return readServerContext?.();
}

export function getActiveLocale(): ShopLocale {
  return getI18nContext()?.locale ?? DEFAULT_LOCALE;
}