/** Canonical SMS template event keys (DB `SmsTemplate.event`). */
export const SMS_TEMPLATE_EVENTS = [
  "OTP",
  "ORDER_PLACED",
  "PAYMENT_FAILED",
  "SHIPPED",
  "DELIVERED",
  "BACK_IN_STOCK",
  "OWNER_NEW_ORDER",
  "OWNER_LOW_STOCK",
  "OWNER_NEEDS_ACTION",
] as const;

export type SmsTemplateEvent = (typeof SMS_TEMPLATE_EVENTS)[number];

export function isSmsTemplateEvent(value: string): value is SmsTemplateEvent {
  return (SMS_TEMPLATE_EVENTS as readonly string[]).includes(value);
}

/** Placeholders allowed in admin-edited bodies per event. */
export const SMS_EVENT_PLACEHOLDERS: Record<SmsTemplateEvent, readonly string[]> = {
  OTP: ["code", "storeName"],
  ORDER_PLACED: ["orderNumber", "total", "storeName", "link"],
  PAYMENT_FAILED: ["orderNumber", "storeName", "link"],
  SHIPPED: ["orderNumber", "trackingCode", "storeName", "link"],
  DELIVERED: ["orderNumber", "storeName", "link"],
  BACK_IN_STOCK: ["product", "sku", "storeName", "link"],
  OWNER_NEW_ORDER: ["orderNumber", "total", "storeName"],
  OWNER_LOW_STOCK: ["sku", "product", "quantity", "storeName"],
  OWNER_NEEDS_ACTION: ["orderNumber", "storeName", "link"],
};