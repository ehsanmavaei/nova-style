import { t } from "@/lib/i18n";
import { WebhooksPanel } from "@/components/admin/webhooks/webhooks-panel";

export default function AdminWebhooksPage() {
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-gray-900">{t("admin.webhooks.title")}</h1>
      <WebhooksPanel />
    </div>
  );
}
