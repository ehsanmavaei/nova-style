import { type SmsTemplateEvent, SMS_EVENT_PLACEHOLDERS, isSmsTemplateEvent } from "./events";

const PLACEHOLDER_RE = /\{([a-zA-Z][a-zA-Z0-9]*)\}/g;

/** Legacy keys still present in older seeded templates — accepted at render time. */
const LEGACY_PLACEHOLDER_ALIASES: Record<string, string> = {
  number: "orderNumber",
  tracking: "trackingCode",
};

export function normalizePlaceholderKey(key: string): string {
  return LEGACY_PLACEHOLDER_ALIASES[key] ?? key;
}

export function extractPlaceholders(body: string): string[] {
  const found = new Set<string>();
  for (const m of body.matchAll(PLACEHOLDER_RE)) {
    const raw = m[1];
    if (raw) found.add(normalizePlaceholderKey(raw));
  }
  return [...found];
}

export function findUnknownPlaceholders(event: string, body: string): string[] {
  if (!isSmsTemplateEvent(event)) {
    return extractPlaceholders(body);
  }
  const allowed = new Set(SMS_EVENT_PLACEHOLDERS[event]);
  return extractPlaceholders(body).filter((p) => !allowed.has(p));
}

export function renderSmsBody(template: string, vars: Record<string, string>): string {
  let out = template;
  for (const [key, value] of Object.entries(vars)) {
    out = out.split(`{${key}}`).join(value);
  }
  for (const [legacy, canonical] of Object.entries(LEGACY_PLACEHOLDER_ALIASES)) {
    const value = vars[canonical];
    if (value !== undefined) {
      out = out.split(`{${legacy}}`).join(value);
    }
  }
  return out;
}

export function samplePreviewVars(
  event: SmsTemplateEvent,
  locale: "fa" | "en",
): Record<string, string> {
  const isFa = locale === "fa";
  const orderNumber = isFa ? "۱۲۳۴۵۶۷۸۹۰" : "1234567890";
  const total = isFa ? "۲۵۰٬۰۰۰ تومان" : "250,000 Toman";
  const link = isFa ? "https://shop.example/fa/account/orders/x" : "https://shop.example/en/account/orders/x";
  const storeName = isFa ? "فروشگاه نمونه" : "Sample Shop";
  const base: Record<string, string> = {
    code: isFa ? "۱۲۳۴۵۶" : "246810",
    storeName,
    orderNumber,
    total,
    link,
    trackingCode: isFa ? "پست-۱۲۳۴۵۶" : "POST-123456",
    product: isFa ? "پیراهن سفید" : "White shirt",
    sku: "SKU-001",
    quantity: isFa ? "۲" : "2",
  };
  const keys = SMS_EVENT_PLACEHOLDERS[event];
  const out: Record<string, string> = {};
  for (const key of keys) {
    out[key] = base[key] ?? "";
  }
  return out;
}