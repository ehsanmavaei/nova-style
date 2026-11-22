import fa from "../../messages/fa.json";
import { DEFAULT_LOCALE } from "@/i18n/config";
import { getActiveLocale, getI18nContext } from "@/lib/i18n/context";
import { translateForLocale, translateWithMessages } from "@/lib/i18n/translate";

export type Messages = typeof fa;

export type MessageKey = keyof Messages | string;

/** Locale-aware `t()` — uses request/cookie locale on server and client provider on the browser. */
export function t(
  key: MessageKey,
  vars?: Record<string, string | number>,
): string {
  const ctx = getI18nContext();
  if (ctx) {
    return translateWithMessages(ctx.messages, ctx.locale, String(key), vars);
  }
  return translateForLocale(DEFAULT_LOCALE, String(key), vars);
}

export { getActiveLocale };
export { formatMoney, formatQuantity, formatDate } from "@/lib/i18n/format";
export { money, quantity, dateText } from "@/lib/i18n/display";
export { bindClientI18n } from "@/lib/i18n/client-store";