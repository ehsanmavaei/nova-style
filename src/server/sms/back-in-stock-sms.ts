import type { ShopLocale } from "@/i18n/config";
import { localizedProductName } from "@/server/content/checkout-snapshots";
import { appBaseUrl } from "@/lib/seo/app-url";
import { getStoreNameForLocale } from "./build-vars";
import { resolveSmsLocaleForCustomer } from "./resolve-locale";
import { sendSmsTemplate } from "./send-template";

export async function sendBackInStockSms(input: {
  phone: string;
  productId: string;
  productSlug: string;
  sku: string;
  customerId: string | null;
  requestLocale?: ShopLocale;
}): Promise<void> {
  const locale = await resolveSmsLocaleForCustomer(
    input.customerId,
    input.requestLocale ?? "fa",
  );
  const product = await localizedProductName(input.productId, locale);
  const storeName = await getStoreNameForLocale(locale);
  const link = `${appBaseUrl()}/${locale}/products/${input.productSlug}`;
  await sendSmsTemplate(
    input.phone,
    "BACK_IN_STOCK",
    {
      product,
      sku: input.sku,
      storeName,
      link,
    },
    locale,
  );
}