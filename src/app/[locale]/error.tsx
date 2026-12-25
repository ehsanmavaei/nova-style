"use client";

import { useEffect, useMemo } from "react";
import { usePathname } from "next/navigation";
import { Link } from "@/i18n/navigation";
import { isShopLocale, textDirection, type ShopLocale } from "@/i18n/config";
import { bindClientI18n } from "@/lib/i18n/client-store";
import { getMessagesForLocale } from "@/lib/i18n/messages";
import { t } from "@/lib/i18n";

function localeFromPath(path: string): ShopLocale {
  const m = path.match(/^\/(fa|en)(\/|$)/);
  const seg = m?.[1];
  return isShopLocale(seg) ? seg : "fa";
}

export default function LocaleSegmentError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const pathname = usePathname() ?? "";
  const locale = useMemo(() => localeFromPath(pathname), [pathname]);
  const dir = textDirection(locale);

  useMemo(() => {
    bindClientI18n(locale, getMessagesForLocale(locale));
    return null;
  }, [locale]);

  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main
      dir={dir}
      lang={locale}
      className="mx-auto flex min-h-[50vh] max-w-lg flex-col items-center justify-center gap-4 px-4 py-16 text-center"
    >
      <h1 className="text-2xl font-bold text-gray-900">{t("pages.error.title")}</h1>
      <p className="text-gray-600">{t("pages.error.body")}</p>
      <div className="flex flex-wrap justify-center gap-3">
        <button
          type="button"
          className="rounded-2xl bg-[var(--color-primary)] px-6 py-2.5 text-sm font-medium text-white"
          onClick={() => reset()}
        >
          {t("pages.error.retry")}
        </button>
        <Link className="text-[var(--color-primary)] underline" href="/">
          {t("pages.notFound.home")}
        </Link>
      </div>
    </main>
  );
}