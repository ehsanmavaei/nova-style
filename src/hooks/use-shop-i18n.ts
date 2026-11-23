"use client";

import { useLocale, useTranslations } from "next-intl";
import type { ShopLocale } from "@/i18n/config";
import { formatMoney, formatQuantity } from "@/lib/i18n/format";

/** Client-only i18n — respects `NextIntlClientProvider` (correct under `/en` and `/fa`). */
export function useShopI18n() {
  const locale = useLocale() as ShopLocale;
  const tr = useTranslations();
  return {
    locale,
    t: (key: string, values?: Record<string, string | number>) =>
      tr(key as never, values as never),
    money: (amount: number, opts?: { suffix?: string }) => formatMoney(amount, locale, opts),
    quantity: (n: number) => formatQuantity(n, locale),
  };
}