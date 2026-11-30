import type { ShopLocale } from "@/i18n/config";
import type { SmsTemplateEvent } from "@/lib/sms/events";
import { buildOrderSmsVars, getStoreNameForLocale } from "./build-vars";
import { sendSmsTemplate } from "./send-template";

type OrderSmsSlice = {
  id: string;
  number: string;
  grandTotal: number;
  locale: ShopLocale;
  trackingCode?: string | null;
};

export async function sendOrderSms(
  phone: string,
  event: SmsTemplateEvent,
  order: OrderSmsSlice,
  extras?: Record<string, string>,
): Promise<void> {
  const storeName = await getStoreNameForLocale(order.locale);
  const vars = {
    ...buildOrderSmsVars({
      locale: order.locale,
      orderId: order.id,
      orderNumber: order.number,
      grandTotal: order.grandTotal,
      storeName,
      trackingCode: order.trackingCode,
    }),
    ...extras,
  };
  await sendSmsTemplate(phone, event, vars, order.locale);
}