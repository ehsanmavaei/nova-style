"use client";

import type { ShopLocale } from "@/i18n/config";
import type { Messages } from "@/lib/i18n/messages";
import { bindClientI18n } from "@/lib/i18n/client-store";

type Props = {
  locale: ShopLocale;
  messages: Messages;
};

/** Keeps legacy sync `t()` working in client components. */
export function I18nClientBind({ locale, messages }: Props) {
  bindClientI18n(locale, messages);
  return null;
}