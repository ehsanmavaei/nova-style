import { t } from "@/lib/i18n";
import { StaffPanel } from "@/components/admin/staff/staff-panel";

export default function AdminStaffPage() {
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-gray-900">{t("admin.staff.title")}</h1>
      <StaffPanel />
    </div>
  );
}
