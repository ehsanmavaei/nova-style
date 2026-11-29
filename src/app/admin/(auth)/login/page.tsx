import { StaffLoginForm } from "@/components/admin/staff-login-form";
import { loadAdminRequestI18n } from "@/lib/i18n/admin-server-i18n";

export default async function AdminLoginPage() {
  await loadAdminRequestI18n();
  return <StaffLoginForm />;
}
