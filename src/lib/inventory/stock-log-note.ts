import type { ShopLocale } from "@/i18n/config";
import { getMessagesForLocale } from "@/lib/i18n/messages";
import { translateWithMessages } from "@/lib/i18n/translate";

const NOTE_CODES = {
  order_sale: "inventory.logNotes.orderSale",
  phone_order_sale: "inventory.logNotes.phoneOrderSale",
  order_return: "inventory.logNotes.orderReturn",
  order_refund: "inventory.logNotes.orderRefund",
  reservation_expired: "inventory.logNotes.reservationExpired",
} as const satisfies Record<string, string>;

type StockLogNoteCode = keyof typeof NOTE_CODES;

export function localizeStockLogNote(
  note: string | null | undefined,
  locale: ShopLocale,
  orderNumber?: string,
): string {
  if (!note?.trim()) return "";
  const code = note.trim() as StockLogNoteCode;
  const key = NOTE_CODES[code];
  if (key) {
    return translateWithMessages(getMessagesForLocale(locale), locale, key as never, {
      number: orderNumber ?? "",
    });
  }
  return note;
}