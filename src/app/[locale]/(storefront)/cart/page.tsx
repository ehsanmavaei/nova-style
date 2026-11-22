import type { Metadata } from "next";
import { Link } from "@/i18n/navigation";
import { localeFromParam } from "@/lib/i18n/locale-param";
import { buildStorefrontMetadata } from "@/lib/seo/page-metadata";
import { t, money } from "@/lib/i18n";
import { enterRequestI18n } from "@/lib/i18n/request-store";
import { getMessagesForLocale } from "@/lib/i18n/messages";
import { getCartView } from "@/server/cart/cart-service";
import { CartLineControls } from "@/components/storefront/cart-line-controls";
import { CartCouponSection } from "@/components/storefront/cart-page-client";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const locale = localeFromParam((await params).locale);
  enterRequestI18n({ locale, messages: getMessagesForLocale(locale) });
  return buildStorefrontMetadata(locale, "/cart", { title: t("cart.title"), noindex: true });
}

export default async function CartPage({ params }: Props) {
  const locale = localeFromParam((await params).locale);
  enterRequestI18n({ locale, messages: getMessagesForLocale(locale) });
  const cart = await getCartView({ createIfMissing: false });
  return (
    <main className="mx-auto w-full max-w-3xl space-y-6 overflow-x-hidden px-4 py-8 md:px-8">
      <h1 className="text-xl font-bold text-gray-900 md:text-2xl">{t("cart.title")}</h1>
      {cart.items.length === 0 ? (
        <p className="rounded-2xl bg-[var(--surface-muted)] p-6 text-center text-gray-600">{t("cart.empty")}</p>
      ) : (
        <ul className="divide-y divide-gray-100 overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
          {cart.items.map((item) => (
            <li key={item.id} className="flex flex-wrap items-center justify-between gap-3 p-4 text-sm">
              <div>
                <Link href={`/p/${item.productSlug}`} className="font-medium text-gray-900">
                  {item.productName}
                </Link>
                <p className="text-xs text-gray-500" dir="ltr">
                  {item.sku}
                </p>
                <p>{money(item.unitPrice)}</p>
              </div>
              <CartLineControls itemId={item.id} quantity={item.quantity} />
              <p className="font-semibold">{money(item.lineTotal)}</p>
            </li>
          ))}
        </ul>
      )}
      <CartCouponSection />
      <div className="flex items-center justify-between border-t border-gray-100 pt-4">
        <span>{t("cart.subtotal")}</span>
        <span className="text-lg font-bold">{money(cart.subtotal)}</span>
      </div>
      <Link
        href="/checkout"
        className="inline-flex min-h-[44px] items-center rounded-2xl bg-[var(--color-primary)] px-6 text-sm font-medium text-white"
      >
        {t("cart.checkout")}
      </Link>
    </main>
  );
}
