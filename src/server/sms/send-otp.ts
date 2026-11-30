import type { ShopLocale } from "@/i18n/config";
import { renderSmsBody } from "@/lib/sms/placeholders";
import type { SmsSendResult } from "./types";
import { getSmsProvider } from "./factory";
import { getStoreNameForLocale } from "./build-vars";
import { loadSmsTemplateBody } from "./load-body";

export async function sendOtpFromTemplate(
  phone: string,
  code: string,
  locale: ShopLocale,
): Promise<SmsSendResult> {
  const loaded = await loadSmsTemplateBody("OTP", locale);
  if (!loaded) {
    return { ok: false, error: "otp_template_missing" };
  }
  const storeName = await getStoreNameForLocale(locale);
  const body = renderSmsBody(loaded.body, { code, storeName });
  const sms = getSmsProvider();
  return sms.sendText(phone, body);
}