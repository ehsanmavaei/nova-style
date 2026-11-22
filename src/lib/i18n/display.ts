import { getActiveLocale } from "@/lib/i18n";
import { formatDate, formatMoney, formatQuantity } from "@/lib/i18n/format";

/** Format money for the active request/client locale. */
export function money(amount: number, opts?: { suffix?: string }): string {
  return formatMoney(amount, getActiveLocale(), opts);
}

export function quantity(n: number): string {
  return formatQuantity(n, getActiveLocale());
}

export function dateText(value: unknown, opts?: { withTime?: boolean; relative?: boolean }): string {
  return formatDate(value, getActiveLocale(), opts);
}