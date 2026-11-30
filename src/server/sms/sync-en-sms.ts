import { ShopLocale } from "@prisma/client";
import type { Db } from "./sync-fa-sms";

export async function syncSmsTemplateEnTranslation(
  db: Db,
  templateId: string,
  body: string | null | undefined,
) {
  const trimmed = body?.trim() ?? "";
  if (!trimmed) {
    await db.smsTemplateTranslation.deleteMany({
      where: { templateId, locale: ShopLocale.en },
    });
    return;
  }
  await db.smsTemplateTranslation.upsert({
    where: { templateId_locale: { templateId, locale: ShopLocale.en } },
    create: { templateId, locale: ShopLocale.en, body: trimmed },
    update: { body: trimmed },
  });
}