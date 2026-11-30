import type { ShopLocale } from "@/i18n/config";
import { renderSmsBody } from "@/lib/sms/placeholders";
import { getSmsProvider } from "./factory";
import { loadSmsTemplateBody } from "./load-body";

export async function sendSmsTemplate(
  phone: string,
  event: string,
  vars: Record<string, string>,
  locale: ShopLocale,
): Promise<void> {
  const loaded = await loadSmsTemplateBody(event, locale);
  if (!loaded) return;
  const body = renderSmsBody(loaded.body, vars);
  const sms = getSmsProvider();
  await sms.sendText(phone, body);
}