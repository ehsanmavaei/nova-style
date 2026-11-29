import "server-only";

import { cache } from "react";
import type { ShopLocale } from "@/i18n/config";
import { getMessagesForLocale } from "@/lib/i18n/messages";
import { enterRequestI18n } from "@/lib/i18n/request-store";
import { formatDate, formatMoney, formatQuantity } from "@/lib/i18n/format";
import { resolveAdminLocale } from "@/lib/i18n/resolve-admin-locale";
import { translateWithMessages } from "@/lib/i18n/translate";

/** Cached per request — call from every admin RSC segment (layout, page, loading with copy). */
export const loadAdminRequestI18n = cache(async () => {
  const locale = await resolveAdminLocale();
  const messages = getMessagesForLocale(locale);
  const ctx = { locale, messages };
  enterRequestI18n(ctx);
  return ctx;
});

export type AdminRscI18n = {
  locale: ShopLocale;
  messages: ReturnType<typeof getMessagesForLocale>;
  st: (key: string, vars?: Record<string, string | number>) => string;
  money: (amount: number, opts?: { suffix?: string }) => string;
  qty: (n: number) => string;
  date: (value: unknown, opts?: { withTime?: boolean; relative?: boolean }) => string;
};

/** Bind admin locale for the current RSC segment (safe to call multiple times per request). */
export async function getAdminRscI18n(): Promise<AdminRscI18n> {
  const { locale, messages } = await loadAdminRequestI18n();
  const st = (key: string, vars?: Record<string, string | number>) =>
    translateWithMessages(messages, locale, key, vars);
  return {
    locale,
    messages,
    st,
    money: (amount, opts) => formatMoney(amount, locale, opts),
    qty: (n) => formatQuantity(n, locale),
    date: (value, opts) => formatDate(value, locale, opts),
  };
}