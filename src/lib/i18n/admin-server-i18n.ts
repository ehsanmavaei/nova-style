import "server-only";

import { cache } from "react";
import { getMessagesForLocale } from "@/lib/i18n/messages";
import { enterRequestI18n } from "@/lib/i18n/request-store";
import { resolveAdminLocale } from "@/lib/i18n/resolve-admin-locale";

/** Cached per request — safe to call from any admin RSC segment (incl. nested pages). */
export const loadAdminRequestI18n = cache(async () => {
  const locale = await resolveAdminLocale();
  const messages = getMessagesForLocale(locale);
  const ctx = { locale, messages };
  enterRequestI18n(ctx);
  return ctx;
});