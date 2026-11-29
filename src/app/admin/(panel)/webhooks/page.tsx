import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { WebhooksPanel } from "@/components/admin/webhooks/webhooks-panel";
import { loadAdminRequestI18n } from "@/lib/i18n/admin-server-i18n";

export default async function AdminWebhooksPage() {
  await loadAdminRequestI18n();
  return (
    <div className="space-y-4">
      <AdminPageHeader titleKey="admin.webhooks.title" />
      <WebhooksPanel />
    </div>
  );
}