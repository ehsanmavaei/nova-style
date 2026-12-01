import type { PrismaClient } from "@prisma/client";
import { ShopLocale } from "@prisma/client";
import { SMS_TEMPLATE_EVENTS } from "@/lib/sms/events";
import { DEFAULT_SMS_BODIES, DEFAULT_SMS_BODIES_EN } from "@/lib/sms/default-bodies";

export type SyncSmsTemplatesResult = { createdTemplates: number; createdFaTranslations: number };

/**
 * Idempotent production bootstrap: insert missing template events and missing FA rows
 * from legacy `body`. Never updates existing template or translation text.
 */
export async function syncSmsTemplates(prisma: PrismaClient): Promise<SyncSmsTemplatesResult> {
  let createdTemplates = 0;
  let createdFaTranslations = 0;

  for (const event of SMS_TEMPLATE_EVENTS) {
    let row = await prisma.smsTemplate.findUnique({ where: { event } });
    if (!row) {
      const enBody = DEFAULT_SMS_BODIES_EN[event];
      row = await prisma.smsTemplate.create({
        data: {
          event,
          body: DEFAULT_SMS_BODIES[event],
          isActive: true,
          translations: {
            create: [
              { locale: ShopLocale.fa, body: DEFAULT_SMS_BODIES[event] },
              ...(enBody ? [{ locale: ShopLocale.en, body: enBody }] : []),
            ],
          },
        },
      });
      createdTemplates += 1;
      continue;
    }

    const faExists = await prisma.smsTemplateTranslation.findUnique({
      where: { templateId_locale: { templateId: row.id, locale: ShopLocale.fa } },
    });
    if (!faExists) {
      await prisma.smsTemplateTranslation.create({
        data: { templateId: row.id, locale: ShopLocale.fa, body: row.body },
      });
      createdFaTranslations += 1;
    }
  }

  return { createdTemplates, createdFaTranslations };
}