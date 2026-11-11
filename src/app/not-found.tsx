import Link from "next/link";
import { t } from "@/lib/i18n";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-lg flex-col items-center justify-center gap-4 px-4 text-center">
      <h1 className="text-2xl font-bold text-gray-900">{t("pages.notFound.title")}</h1>
      <p className="text-gray-600">{t("pages.notFound.body")}</p>
      <Link className="text-[var(--color-primary)] underline" href="/">
        {t("pages.notFound.home")}
      </Link>
    </main>
  );
}
