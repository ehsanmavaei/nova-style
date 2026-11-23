import { Link } from "@/i18n/navigation";
import { novaPrimaryButton, novaStorefrontMain } from "@/components/storefront/nova/nova-surface";
import { getTranslations } from "next-intl/server";

export default async function StorefrontNotFound() {
  const t = await getTranslations();
  return (
    <main className={`${novaStorefrontMain} flex min-h-[50vh] flex-col items-center justify-center gap-4 overflow-x-hidden text-center`}>
      <div className="w-full max-w-lg rounded-2xl bg-[var(--surface-muted)] p-8">
        <h1 className="text-2xl font-bold text-gray-900">{t("pages.notFound.title")}</h1>
        <p className="mt-3 text-gray-600">{t("pages.notFound.body")}</p>
        <Link className={`${novaPrimaryButton} mt-6`} href="/">
          {t("pages.notFound.home")}
        </Link>
      </div>
    </main>
  );
}
