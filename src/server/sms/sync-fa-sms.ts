import type { Prisma } from "@prisma/client";
import { ShopLocale } from "@prisma/client";

export type Db = Prisma.TransactionClient;

export async function upsertSmsTemplateFaTranslation(
  db: Db,
  templateId: string,
  body: string,
) {
  await db.smsTemplateTranslation.upsert({
    where: { templateId_locale: { templateId, locale: ShopLocale.fa } },
    create: { templateId, locale: ShopLocale.fa, body },
    update: { body },
  });
}