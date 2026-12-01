import type { ShopLocale } from "@/i18n/config";
import { mergeLocalizedField } from "@/server/content/merge-field";
import { prisma } from "@/server/db/prisma";
import { getContentPrimaryLocale } from "@/server/settings/locale-mode";
import { ShopLocale as PrismaShopLocale } from "@prisma/client";

export async function loadSmsTemplateBody(
  event: string,
  locale: ShopLocale,
): Promise<{ body: string; templateId: string } | null> {
  const contentPrimary = await getContentPrimaryLocale();
  const row = await prisma.smsTemplate.findUnique({
    where: { event },
    include: { translations: true },
  });
  if (!row?.isActive) return null;
  const primary =
    row.translations.find((t) => t.locale === contentPrimary)?.body ?? row.body;
  const en = row.translations.find((t) => t.locale === PrismaShopLocale.en)?.body;
  const fa = row.translations.find((t) => t.locale === PrismaShopLocale.fa)?.body;
  const body = mergeLocalizedField(
    locale,
    contentPrimary,
    primary,
    locale === "en" ? en : fa,
    locale === "en" ? fa : en,
    row.body,
  );
  return { body, templateId: row.id };
}