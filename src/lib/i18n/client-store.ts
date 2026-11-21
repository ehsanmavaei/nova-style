import type { ShopLocale } from "@/i18n/config";
import type { Messages } from "@/lib/i18n/messages";

export type I18nRequestContext = {
  locale: ShopLocale;
  messages: Messages;
};

let clientContext: I18nRequestContext | null = null;

export function bindClientI18n(locale: ShopLocale, messages: Messages): void {
  clientContext = { locale, messages };
}

export function getClientI18nContext(): I18nRequestContext | undefined {
  return clientContext ?? undefined;
}