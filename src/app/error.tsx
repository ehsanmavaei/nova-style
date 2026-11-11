"use client";

import { useEffect } from "react";
import Link from "next/link";
import { t } from "@/lib/i18n";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="mx-auto flex min-h-dvh max-w-lg flex-col items-center justify-center gap-4 px-4 text-center">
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
