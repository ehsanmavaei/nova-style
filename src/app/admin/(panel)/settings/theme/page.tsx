import { ThemeSettingsForm } from "@/components/admin/theme-settings-form";
import { prisma } from "@/server/db/prisma";
import { getIntegrationStatus } from "@/server/env/integration-status";
import { t } from "@/lib/i18n";
import { getAdminRscI18n } from "@/lib/i18n/admin-server-i18n";

export default async function AdminThemeSettingsPage() {
  const { st, locale, money, qty, date } = await getAdminRscI18n();
  const settings = await prisma.storeSettings.findUnique({ where: { id: 1 } });
  if (!settings) {
    return <p className="text-sm text-red-600">{st("admin.theme.settingsMissing")}</p>;
  }
  const integrations = getIntegrationStatus();
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">{st("admin.theme.title")}</h1>
      <div className="rounded-[var(--radius)] bg-white p-4 text-sm text-gray-700 ring-1 ring-gray-100">
        <p className="font-medium text-gray-900">{st("admin.theme.integrationsTitle")}</p>
        <ul className="mt-2 list-inside list-disc space-y-1">
          <li>
            {st("admin.theme.sms")}:{" "}
            {integrations.sms === "configured"
              ? st("admin.theme.statusConfigured")
              : st("admin.theme.statusMissing")}
          </li>
          <li>
            {st("admin.theme.payment")}:{" "}
            {integrations.payment === "configured"
              ? st("admin.theme.statusConfigured")
              : st("admin.theme.statusMissing")}
          </li>
          <li>
            {st("admin.theme.telegram")}:{" "}
            {integrations.telegram === "configured"
              ? st("admin.theme.statusConfigured")
              : st("admin.theme.telegramOptional")}
          </li>
          <li>
            {st("admin.theme.webhook")}:{" "}
            {integrations.webhookEncryption === "configured"
              ? st("admin.theme.statusConfigured")
              : st("admin.theme.statusMissing")}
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
