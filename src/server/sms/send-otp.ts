import type { ShopLocale } from "@/i18n/config";
import { renderSmsBody } from "@/lib/sms/placeholders";
import type { SmsSendResult } from "./types";
import { getSmsProvider } from "./factory";
import { getStoreNameForLocale } from "./build-vars";
import { resolveOtpSmsTemplateText } from "./otp-body";

export async function sendOtpFromTemplate(
  phone: string,
  code: string,
  locale: ShopLocale,
): Promise<SmsSendResult> {
  const storeName = await getStoreNameForLocale(locale);
  const template = await resolveOtpSmsTemplateText(locale);
  const body = renderSmsBody(template, { code, storeName });
  const sms = getSmsProvider();
  return sms.sendText(phone, body);
}