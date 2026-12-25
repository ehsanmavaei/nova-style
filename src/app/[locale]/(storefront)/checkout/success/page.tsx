import { Link } from "@/i18n/navigation";
import { Suspense } from "react";
import { CheckoutSuccessActions } from "@/components/storefront/checkout-success-actions";
import { t } from "@/lib/i18n";
import { bindRequestI18nFromParam } from "@/lib/i18n/locale-param";

type Props = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ number?: string; orderId?: string; paid?: string }>;
};

export default async function CheckoutSuccessPage({ params, searchParams }: Props) {
  bindRequestI18nFromParam((await params).locale);
  const sp = await searchParams;
  const failed = sp.paid === "0";
  return (
    <main className="mx-auto max-w-lg space-y-4 overflow-x-hidden px-4 py-12 text-center md:px-8">
      <div className="rounded-2xl border border-gray-100 bg-white p-8 shadow-sm">
      <h1
        className={`text-xl font-bold ${failed ? "text-red-800" : "text-green-800"}`}
      >
        {failed ? t("checkout.failedTitle") : t("checkout.successTitle")}
      </h1>
      {sp.number && (
        <p className="text-sm text-gray-700">{t("checkout.orderNumber", { number: sp.number })}</p>
      )}
      <p className="text-sm text-gray-600">
        {failed ? t("checkout.failedBody") : t("checkout.successBody")}
      </p>
      <Suspense>
        <CheckoutSuccessActions />
      </Suspense>
      <Link href="/" className="mt-4 inline-block text-[var(--color-primary)] underline">
        {t("pages.notFound.home")}
      </Link>
      </div>
    </main>
  );
}
