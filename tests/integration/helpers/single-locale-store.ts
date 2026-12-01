import { LocaleMode as PrismaLocaleMode, ShopLocale as PrismaShopLocale } from "@prisma/client";
import { expect } from "vitest";
import type { LocaleMode } from "@/lib/i18n/locale-mode";
import type { ShopLocale } from "@/i18n/config";
import { contentPrimaryLocale } from "@/lib/i18n/locale-mode";
import { DEFAULT_SMS_BODIES, DEFAULT_SMS_BODIES_EN } from "@/lib/sms/default-bodies";
import { SMS_TEMPLATE_EVENTS } from "@/lib/sms/events";
import { prisma } from "@/server/db/prisma";
import { invalidateLocaleModeCaches } from "@/server/settings/locale-mode";

export function toPrismaMode(mode: LocaleMode): PrismaLocaleMode {
  if (mode === "EN_ONLY") return PrismaLocaleMode.EN_ONLY;
  if (mode === "FA_ONLY") return PrismaLocaleMode.FA_ONLY;
  return PrismaLocaleMode.BOTH;
}

export async function setStoreLocaleMode(mode: LocaleMode): Promise<void> {
  await prisma.storeSettings.update({
    where: { id: 1 },
    data: {
      localeMode: toPrismaMode(mode),
      defaultLocale: mode === "EN_ONLY" ? "en" : "fa",
    },
  });
  invalidateLocaleModeCaches();
}

export async function restoreStoreBothFa(): Promise<void> {
  await setStoreLocaleMode("BOTH");
  await restoreDefaultSmsTemplatesForTests();
}

async function restoreDefaultSmsTemplatesForTests(): Promise<void> {
  for (const event of SMS_TEMPLATE_EVENTS) {
    const faBody = DEFAULT_SMS_BODIES[event];
    const enBody = DEFAULT_SMS_BODIES_EN[event];
    const row = await prisma.smsTemplate.findUnique({ where: { event } });
    if (!row) continue;
    await prisma.smsTemplate.update({ where: { id: row.id }, data: { body: faBody } });
    await prisma.smsTemplateTranslation.upsert({
      where: { templateId_locale: { templateId: row.id, locale: PrismaShopLocale.fa } },
      create: { templateId: row.id, locale: PrismaShopLocale.fa, body: faBody },
      update: { body: faBody },
    });
    if (enBody) {
      await prisma.smsTemplateTranslation.upsert({
        where: { templateId_locale: { templateId: row.id, locale: PrismaShopLocale.en } },
        create: { templateId: row.id, locale: PrismaShopLocale.en, body: enBody },
        update: { body: enBody },
      });
    }
  }
}

export async function expectNoTranslationLocale(
  table:
    | "product"
    | "category"
    | "brand"
    | "page"
    | "faq"
    | "banner"
    | "storeSettings"
    | "smsTemplate",
  entityId: string,
  locale: ShopLocale,
): Promise<void> {
  const count = await countTranslation(table, entityId, locale);
  expect(count).toBe(0);
}

export async function expectPrimaryTranslation(
  mode: LocaleMode,
  table:
    | "product"
    | "category"
    | "brand"
    | "page"
    | "faq"
    | "banner"
    | "storeSettings"
    | "smsTemplate",
  entityId: string,
  matcher: (row: Record<string, unknown>) => void,
): Promise<void> {
  const primary = contentPrimaryLocale(mode);
  const row = await findTranslation(table, entityId, primary);
  expect(row).toBeTruthy();
  matcher(row!);
}

async function countTranslation(
  table: string,
  entityId: string,
  locale: ShopLocale,
): Promise<number> {
  switch (table) {
    case "product":
      return prisma.productTranslation.count({ where: { productId: entityId, locale } });
    case "category":
      return prisma.categoryTranslation.count({ where: { categoryId: entityId, locale } });
    case "brand":
      return prisma.brandTranslation.count({ where: { brandId: entityId, locale } });
    case "page":
      return prisma.pageTranslation.count({ where: { pageId: entityId, locale } });
    case "faq":
      return prisma.faqTranslation.count({ where: { faqId: entityId, locale } });
    case "banner":
      return prisma.bannerTranslation.count({ where: { bannerId: entityId, locale } });
    case "storeSettings":
      return prisma.storeSettingsTranslation.count({ where: { settingsId: Number(entityId), locale } });
    case "smsTemplate":
      return prisma.smsTemplateTranslation.count({ where: { templateId: entityId, locale } });
    default:
      return 0;
  }
}

async function findTranslation(
  table: string,
  entityId: string,
  locale: ShopLocale,
): Promise<Record<string, unknown> | null> {
  switch (table) {
    case "product":
      return prisma.productTranslation.findUnique({
        where: { productId_locale: { productId: entityId, locale } },
      });
    case "category":
      return prisma.categoryTranslation.findUnique({
        where: { categoryId_locale: { categoryId: entityId, locale } },
      });
    case "brand":
      return prisma.brandTranslation.findUnique({ where: { brandId_locale: { brandId: entityId, locale } } });
    case "page":
      return prisma.pageTranslation.findUnique({ where: { pageId_locale: { pageId: entityId, locale } } });
    case "faq":
      return prisma.faqTranslation.findUnique({ where: { faqId_locale: { faqId: entityId, locale } } });
    case "banner":
      return prisma.bannerTranslation.findUnique({
        where: { bannerId_locale: { bannerId: entityId, locale } },
      });
    case "storeSettings":
      return prisma.storeSettingsTranslation.findUnique({
        where: { settingsId_locale: { settingsId: Number(entityId), locale } },
      });
    case "smsTemplate":
      return prisma.smsTemplateTranslation.findUnique({
        where: { templateId_locale: { templateId: entityId, locale } },
      });
    default:
      return null;
  }
}