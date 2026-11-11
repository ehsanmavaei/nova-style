import { ThemeSettingsForm } from "@/components/admin/theme-settings-form";
import { prisma } from "@/server/db/prisma";
import { getIntegrationStatus } from "@/server/env/integration-status";
import { t } from "@/lib/i18n";

export default async function AdminThemeSettingsPage() {
  const settings = await prisma.storeSettings.findUnique({ where: { id: 1 } });
  if (!settings) {
    return <p className="text-sm text-red-600">{t("admin.theme.settingsMissing")}</p>;
  }
  const integrations = getIntegrationStatus();
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">{t("admin.theme.title")}</h1>
      <div className="rounded-[var(--radius)] bg-white p-4 text-sm text-gray-700 ring-1 ring-gray-100">
        <p className="font-medium text-gray-900">{t("admin.theme.integrationsTitle")}</p>
        <ul className="mt-2 list-inside list-disc space-y-1">
          <li>
            {t("admin.theme.sms")}:{" "}
            {integrations.sms === "configured"
              ? t("admin.theme.statusConfigured")
              : t("admin.theme.statusMissing")}
          </li>
          <li>
            {t("admin.theme.payment")}:{" "}
            {integrations.payment === "configured"
              ? t("admin.theme.statusConfigured")
              : t("admin.theme.statusMissing")}
          </li>
          <li>
            {t("admin.theme.telegram")}:{" "}
            {integrations.telegram === "configured"
              ? t("admin.theme.statusConfigured")
              : t("admin.theme.telegramOptional")}
          </li>
          <li>
            {t("admin.theme.webhook")}:{" "}
            {integrations.webhookEncryption === "configured"
              ? t("admin.theme.statusConfigured")
              : t("admin.theme.statusMissing")}
          </li>
        </ul>
      </div>
      <ThemeSettingsForm
        initialPrimary={settings.primaryColor}
        initialAccent={settings.accentColor}
        initialRadius={settings.radius}
      />
    </div>
  );
}
