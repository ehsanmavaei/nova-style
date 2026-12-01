import { LocaleMode as PrismaLocaleMode, ShopLocale as PrismaShopLocale } from "@prisma/client";
import { LocalizationSettingsForm } from "@/components/admin/localization-settings-form";
import { StoreSettingsContentForm } from "@/components/admin/store-settings-content-form";
import type { ShopLocale } from "@/i18n/config";
import type { LocaleMode } from "@/lib/i18n/locale-mode";
import { prisma } from "@/server/db/prisma";
import { getAdminRscI18n } from "@/lib/i18n/admin-server-i18n";

function fromDb(locale: PrismaShopLocale): ShopLocale {
  return locale === PrismaShopLocale.en ? "en" : "fa";
}

function fromDbMode(mode: PrismaLocaleMode): LocaleMode {
  if (mode === PrismaLocaleMode.EN_ONLY) return "EN_ONLY";
  if (mode === PrismaLocaleMode.FA_ONLY) return "FA_ONLY";
  return "BOTH";
}

export default async function AdminLocalizationSettingsPage() {
  const { st, locale, money, qty, date } = await getAdminRscI18n();
  const settings = await prisma.storeSettings.findUnique({
    where: { id: 1 },
    include: { translations: true },
  });
  if (!settings) {
    return <p className="text-sm text-red-600">{st("admin.theme.settingsMissing")}</p>;
  }
  const enRow = settings.translations.find((tr) => tr.locale === "en");
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">{st("admin.localization.title")}</h1>
      <LocalizationSettingsForm
        initialLocale={fromDb(settings.defaultLocale)}
        initialMode={fromDbMode(settings.localeMode)}
      />
      <StoreSettingsContentForm
        initial={{
          storeName: settings.storeName,
          address: settings.address ?? "",
          defaultSeoTitle: settings.defaultSeoTitle ?? "",
          defaultSeoDescription: settings.defaultSeoDescription ?? "",
          maintenanceMessage: settings.maintenanceMessage ?? "",
          en: {
            storeName: enRow?.storeName ?? "",
            address: enRow?.address ?? "",
            defaultSeoTitle: enRow?.defaultSeoTitle ?? "",
            defaultSeoDescription: enRow?.defaultSeoDescription ?? "",
            maintenanceMessage: enRow?.maintenanceMessage ?? "",
          },
        }}
      />
    </div>
  );
}