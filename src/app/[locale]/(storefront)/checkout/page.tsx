import type { Metadata } from "next";
import { bindRequestI18nFromParam } from "@/lib/i18n/locale-param";
import { buildStorefrontPageMetadata } from "@/lib/seo/storefront-page-metadata";
import { t } from "@/lib/i18n";
import { CheckoutWizard } from "@/components/storefront/checkout-wizard";
import { novaStorefrontMain } from "@/components/storefront/nova/nova-surface";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const locale = bindRequestI18nFromParam((await params).locale);
  return buildStorefrontPageMetadata(locale, "/checkout", { title: t("checkout.title"), noindex: true });
}

export default function CheckoutPage() {
  return (
    <main className={`${novaStorefrontMain} max-w-lg overflow-x-hidden space-y-4`}>
      <h1 className="text-xl font-bold text-gray-900 md:text-2xl">{t("checkout.title")}</h1>
      <div className="rounded-2xl border border-gray-100 bg-white p-4 shadow-sm md:p-6">
        <CheckoutWizard />
      </div>
    </main>
  );
}
