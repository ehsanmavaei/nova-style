import type { ShopLocale } from "@/i18n/config";
import { getMessagesForLocale } from "@/lib/i18n/messages";
import { translateWithMessages } from "@/lib/i18n/translate";
import { prisma } from "@/server/db/prisma";
import { ShopLocale as PrismaShopLocale } from "@prisma/client";

export function defaultOtpSmsTemplateFromCatalog(locale: ShopLocale): string {
  const messages = getMessagesForLocale(locale);
  return translateWithMessages(messages, locale, "sms.otp.default");
}

/**
 * OTP SMS body: locale translation → FA translation → catalog default.
 * Never throws; always returns a template string with {code} and {storeName}.
 */
export async function resolveOtpSmsTemplateText(locale: ShopLocale): Promise<string> {
  const row = await prisma.smsTemplate.findUnique({
    where: { event: "OTP" },
    include: { translations: true },
  });
  if (row?.isActive) {
    const faRow = row.translations.find((t) => t.locale === PrismaShopLocale.fa);
    const enRow = row.translations.find((t) => t.locale === PrismaShopLocale.en);
    const fa = (faRow?.body ?? row.body)?.trim();
    const en = enRow?.body?.trim();
    if (locale === "en") {
      if (en) return en;
      if (fa) return fa;
    } else if (fa) {
      return fa;
    }
  }
  return defaultOtpSmsTemplateFromCatalog(locale);
}