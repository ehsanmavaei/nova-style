import type { ShopLocale } from "@/i18n/config";
import { getMessagesForLocale } from "@/lib/i18n/messages";
import { translateWithMessages } from "@/lib/i18n/translate";

const NOTE_CODES = {
  manual_phone_order: "account.orders.timelineNotes.manualPhoneOrder",
  late_payment_stock: "account.orders.timelineNotes.latePaymentStock",
  unpaid_auto_cancel: "account.orders.timelineNotes.unpaidAutoCancel",
  full_refund: "account.orders.timelineNotes.fullRefund",
} as const satisfies Record<string, string>;

/** Known system note codes → localized label; legacy FA/staff text passes through. */
export function localizeOrderTimelineNote(
  note: string | null | undefined,
  locale: ShopLocale,
  orderNumber?: string,
): string | null {
  if (!note?.trim()) return null;
  const code = note.trim();
  const key = (NOTE_CODES as Record<string, (typeof NOTE_CODES)[keyof typeof NOTE_CODES] | undefined>)[
    code
  ];
  if (key) {
    return translateWithMessages(getMessagesForLocale(locale), locale, key as never, {
      number: orderNumber ?? "",
    });
  }
  return note;
}