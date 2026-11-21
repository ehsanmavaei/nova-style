import { getRequestConfig } from "next-intl/server";
import { bootstrapRequestI18n } from "@/lib/i18n/request-store";

export default getRequestConfig(async () => {
  const { locale, messages } = await bootstrapRequestI18n();
  return {
    locale,
    messages,
  };
});