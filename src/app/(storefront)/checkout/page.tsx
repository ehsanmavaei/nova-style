import { t } from "@/lib/i18n";
import { CheckoutWizard } from "@/components/storefront/checkout-wizard";
import { novaStorefrontMain } from "@/components/storefront/nova/nova-surface";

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
