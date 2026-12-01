import type { ShopLocale } from "@/i18n/config";
import { formatMoney, formatQuantity } from "@/lib/i18n/format";
import { toPersianDigits } from "@/lib/money/format-price";
import { mergeLocalizedField } from "@/server/content/merge-field";
import { prisma } from "@/server/db/prisma";
import { getContentPrimaryLocale } from "@/server/settings/locale-mode";
import { ShopLocale as PrismaShopLocale } from "@prisma/client";
import { appBaseUrl } from "@/lib/seo/app-url";

export async function getStoreNameForLocale(locale: ShopLocale): Promise<string> {
  const contentPrimary = await getContentPrimaryLocale();
  const settings = await prisma.storeSettings.findUnique({
    where: { id: 1 },
    include: { translations: true },
  });
  if (!settings) return "";
  const primaryRow = settings.translations.find((t) => t.locale === contentPrimary);
  const enRow = settings.translations.find((t) => t.locale === PrismaShopLocale.en);
  const faRow = settings.translations.find((t) => t.locale === PrismaShopLocale.fa);
  return mergeLocalizedField(
    locale,
    contentPrimary,
    primaryRow?.storeName,
    locale === "en" ? enRow?.storeName : faRow?.storeName,
    locale === "en" ? faRow?.storeName : enRow?.storeName,
    settings.storeName,
  );
}

export function orderAccountLink(orderId: string, locale: ShopLocale): string {
  return `${appBaseUrl()}/${locale}/account/orders/${orderId}`;
}

function formatSmsOrderNumber(number: string, locale: ShopLocale): string {
  if (/^\d+$/.test(number)) {
    return formatQuantity(Number(number), locale);
  }
  return locale === "fa" ? toPersianDigits(number) : number;
}

export function buildOrderSmsVars(input: {
  locale: ShopLocale;
  orderId: string;
  orderNumber: string;
  grandTotal?: number;
  storeName: string;
  trackingCode?: string | null;
}): Record<string, string> {
  const vars: Record<string, string> = {
    orderNumber: formatSmsOrderNumber(input.orderNumber, input.locale),
    storeName: input.storeName,
    link: orderAccountLink(input.orderId, input.locale),
  };
  if (input.grandTotal !== undefined) {
    vars.total = formatMoney(input.grandTotal, input.locale);
  }
  if (input.trackingCode) {
    vars.trackingCode =
      input.locale === "fa" ? toPersianDigits(input.trackingCode) : input.trackingCode;
  }
  return vars;
}