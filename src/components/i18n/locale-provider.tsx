"use client";

import { NextIntlClientProvider } from "next-intl";
import type { ReactNode } from "react";
import type { ShopLocale } from "@/i18n/config";
import type { Messages } from "@/lib/i18n/messages";
import { I18nClientBind } from "@/components/i18n/i18n-client-bind";

type Props = {
  locale: ShopLocale;
  messages: Messages;
  children: ReactNode;
};

export function LocaleProvider({ locale, messages, children }: Props) {
  return (
    <NextIntlClientProvider locale={locale} messages={messages} timeZone="Asia/Tehran">
      <I18nClientBind locale={locale} messages={messages} />
      {children}
    </NextIntlClientProvider>
  );
}