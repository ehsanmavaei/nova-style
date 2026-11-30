import type { ShopLocale } from "@/i18n/config";
import { prisma } from "@/server/db/prisma";
import { ShopLocale as PrismaShopLocale } from "@prisma/client";

export async function loadSmsTemplateBody(
  event: string,
  locale: ShopLocale,
): Promise<{ body: string; templateId: string } | null> {
  const row = await prisma.smsTemplate.findUnique({
    where: { event },
    include: { translations: true },
  });
  if (!row?.isActive) return null;
  const fa =
    row.translations.find((t) => t.locale === PrismaShopLocale.fa)?.body ?? row.body;
  const en = row.translations.find((t) => t.locale === PrismaShopLocale.en)?.body;
  const body = locale === "en" ? (en?.trim() ? en : fa) : fa;
  return { body, templateId: row.id };
}