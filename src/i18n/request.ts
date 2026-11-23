import { getRequestConfig } from "next-intl/server";
import { DEFAULT_LOCALE, isShopLocale } from "@/i18n/config";
import { getMessagesForLocale } from "@/lib/i18n/messages";
import { enterRequestI18n } from "@/lib/i18n/request-store";

export default getRequestConfig(async ({ requestLocale }) => {
  const raw = await requestLocale;
  const locale = isShopLocale(raw) ? raw : DEFAULT_LOCALE;
  const messages = getMessagesForLocale(locale);
  enterRequestI18n({ locale, messages });
  return { locale, messages };
});