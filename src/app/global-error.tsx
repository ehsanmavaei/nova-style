"use client";

import { useMemo } from "react";
import { LOCALE_COOKIE, isShopLocale, textDirection, type ShopLocale } from "@/i18n/config";
import { bindClientI18n } from "@/lib/i18n/client-store";
import { getMessagesForLocale } from "@/lib/i18n/messages";
import { t } from "@/lib/i18n";

function readLocaleFromRequest(): ShopLocale {
  if (typeof window !== "undefined") {
    const m = window.location.pathname.match(/^\/(fa|en)(\/|$)/);
    const fromPath = m?.[1];
    if (isShopLocale(fromPath)) {
      return fromPath;
    }
  }
  if (typeof document === "undefined") {
    return "fa";
  }
  const match = document.cookie.match(new RegExp(`(?:^|; )${LOCALE_COOKIE}=([^;]*)`));
  const value = match?.[1] ? decodeURIComponent(match[1]) : null;
  return isShopLocale(value) ? value : "fa";
}

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const locale = useMemo(() => readLocaleFromRequest(), []);
  const dir = textDirection(locale);

  useMemo(() => {
    bindClientI18n(locale, getMessagesForLocale(locale));
    return null;
  }, [locale]);

  return (
    <html lang={locale} dir={dir}>
      <body className="mx-auto flex min-h-dvh max-w-lg flex-col items-center justify-center gap-4 px-4 text-center">
        <h1 className="text-2xl font-bold text-gray-900">{t("pages.globalError.title")}</h1>
        <p className="text-sm text-gray-600">
          {t("pages.globalError.body")}
          {error.digest ? ` (${error.digest})` : ""}
        </p>
        <button
          type="button"
          onClick={() => reset()}
          className="min-h-[44px] min-w-[120px] rounded-2xl bg-[var(--color-primary)] px-6 py-2.5 text-sm font-medium text-white"
        >
          {t("pages.globalError.retry")}
        </button>
      </body>
    </html>
  );
}