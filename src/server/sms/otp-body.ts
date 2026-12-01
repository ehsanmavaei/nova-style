import type { ShopLocale } from "@/i18n/config";
import { getMessagesForLocale } from "@/lib/i18n/messages";
import { translateWithMessages } from "@/lib/i18n/translate";
import { mergeLocalizedField } from "@/server/content/merge-field";
import { prisma } from "@/server/db/prisma";
import { getContentPrimaryLocale } from "@/server/settings/locale-mode";
import { ShopLocale as PrismaShopLocale } from "@prisma/client";

export function defaultOtpSmsTemplateFromCatalog(locale: ShopLocale): string {
  const messages = getMessagesForLocale(locale);
  return translateWithMessages(messages, locale, "sms.otp.default");
}

/**
 * OTP SMS body: locale translation → primary translation → catalog default.
 * Never throws; always returns a template string with {code} and {storeName}.
 */
export async function resolveOtpSmsTemplateText(locale: ShopLocale): Promise<string> {
  const contentPrimary = await getContentPrimaryLocale();
  const row = await prisma.smsTemplate.findUnique({
    where: { event: "OTP" },
    include: { translations: true },
  });
  if (row?.isActive) {
    const primaryRow = row.translations.find((t) => t.locale === contentPrimary);
    const enRow = row.translations.find((t) => t.locale === PrismaShopLocale.en);
    const faRow = row.translations.find((t) => t.locale === PrismaShopLocale.fa);
    const merged = mergeLocalizedField(
      locale,
      contentPrimary,
      primaryRow?.body ?? row.body,
      locale === "en" ? enRow?.body : faRow?.body,
      locale === "en" ? faRow?.body : enRow?.body,
      row.body,
    ).trim();
    if (merged) return merged;
  }
  return defaultOtpSmsTemplateFromCatalog(locale);
}