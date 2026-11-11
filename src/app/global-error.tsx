"use client";

import { t } from "@/lib/i18n";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="fa" dir="rtl">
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
