import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { ActivityPanel } from "@/components/admin/activity/activity-panel";
import { loadAdminRequestI18n } from "@/lib/i18n/admin-server-i18n";

export default async function AdminActivityPage() {
  await loadAdminRequestI18n();
  return (
    <div className="space-y-4">
      <AdminPageHeader titleKey="admin.activity.title" />
      <ActivityPanel />
    </div>
  );
}