import { ShopLocale as PrismaShopLocale } from "@prisma/client";
import { LocalizationSettingsForm } from "@/components/admin/localization-settings-form";
import type { ShopLocale } from "@/i18n/config";
import { prisma } from "@/server/db/prisma";
import { t } from "@/lib/i18n";

function fromDb(locale: PrismaShopLocale): ShopLocale {
  return locale === PrismaShopLocale.en ? "en" : "fa";
}

export default async function AdminLocalizationSettingsPage() {
  const settings = await prisma.storeSettings.findUnique({ where: { id: 1 } });
  if (!settings) {
    return <p className="text-sm text-red-600">{t("admin.theme.settingsMissing")}</p>;
  }
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">{t("admin.localization.title")}</h1>
      <LocalizationSettingsForm initialLocale={fromDb(settings.defaultLocale)} />
    </div>
  );
}