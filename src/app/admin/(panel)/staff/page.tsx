import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { StaffPanel } from "@/components/admin/staff/staff-panel";
import { loadAdminRequestI18n } from "@/lib/i18n/admin-server-i18n";

export default async function AdminStaffPage() {
  await loadAdminRequestI18n();
  return (
    <div className="space-y-4">
      <AdminPageHeader titleKey="admin.staff.title" />
      <StaffPanel />
    </div>
  );
}