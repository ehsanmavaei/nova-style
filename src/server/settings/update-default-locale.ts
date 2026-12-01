import { ShopLocale as PrismaShopLocale } from "@prisma/client";
import type { ShopLocale } from "@/i18n/config";
import { prisma } from "@/server/db/prisma";
import { logActivity } from "@/server/activity/write";
import { clearStoreDefaultLocaleCache } from "@/lib/i18n/resolve-locale";
import { invalidateLocaleModeCaches } from "@/server/settings/locale-mode";

function toPrisma(locale: ShopLocale): PrismaShopLocale {
  return locale === "en" ? PrismaShopLocale.en : PrismaShopLocale.fa;
}

export async function updateDefaultLocale(
  defaultLocale: ShopLocale,
  staffId: string,
): Promise<void> {
  const before = await prisma.storeSettings.findUnique({ where: { id: 1 } });
  await prisma.storeSettings.update({
    where: { id: 1 },
    data: { defaultLocale: toPrisma(defaultLocale) },
  });
  invalidateLocaleModeCaches();
  await logActivity({
    staffId,
    action: "update",
    entityType: "store_settings",
    entityId: "1",
    diff: {
      before: before ? { defaultLocale: before.defaultLocale } : null,
      after: { defaultLocale },
    },
  });
}