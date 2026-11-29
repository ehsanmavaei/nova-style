import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { ReportsPanel } from "@/components/admin/reports/reports-panel";
import { loadAdminRequestI18n } from "@/lib/i18n/admin-server-i18n";

export default async function AdminReportsPage() {
  await loadAdminRequestI18n();
  return (
    <div className="space-y-4">
      <AdminPageHeader titleKey="admin.reports.title" />
      <ReportsPanel />
    </div>
  );
}