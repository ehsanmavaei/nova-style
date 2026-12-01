import type { SmsTemplateEvent } from "./events";

/** Default FA bodies for missing `SmsTemplate` rows (production bootstrap). */
export const DEFAULT_SMS_BODIES: Record<SmsTemplateEvent, string> = {
  OTP: "کد ورود {storeName}: {code}",
  ORDER_PLACED: "سفارش {orderNumber} ثبت شد. مجموع: {total}. {link}",
  PAYMENT_FAILED: "پرداخت سفارش {orderNumber} ناموفق بود. {link}",
  SHIPPED: "سفارش {orderNumber} ارسال شد. رهگیری: {trackingCode}. {link}",
  DELIVERED: "سفارش {orderNumber} تحویل شد. {link}",
  BACK_IN_STOCK: "{product} موجود شد. {link}",
  OWNER_NEW_ORDER: "سفارش جدید {orderNumber} — {total}",
  OWNER_LOW_STOCK: "موجودی کم: {product} ({sku}) — {quantity}",
  OWNER_NEEDS_ACTION: "سفارش {orderNumber} نیازمند اقدام. {link}",
};

/** Optional EN defaults when **creating** a new template row (never overwrites existing). */
export const DEFAULT_SMS_BODIES_EN: Partial<Record<SmsTemplateEvent, string>> = {
  OTP: "{storeName} login code: {code}",
  ORDER_PLACED: "Order {orderNumber} placed. Total: {total}. {link}",
  PAYMENT_FAILED: "Payment failed for order {orderNumber}. {link}",
  SHIPPED: "Order {orderNumber} shipped. Tracking: {trackingCode}. {link}",
  DELIVERED: "Order {orderNumber} delivered. {link}",
  BACK_IN_STOCK: "{product} is back in stock. {link}",
  OWNER_NEW_ORDER: "New order {orderNumber} — {total}",
  OWNER_LOW_STOCK: "Low stock: {product} ({sku}) — {quantity}",
  OWNER_NEEDS_ACTION: "Order {orderNumber} needs action. {link}",
};