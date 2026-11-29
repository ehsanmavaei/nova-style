import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { ManualPhoneOrderForm } from "@/components/admin/manual-phone-order-form";
import { loadAdminRequestI18n } from "@/lib/i18n/admin-server-i18n";

export default async function ManualOrderPage() {
  await loadAdminRequestI18n();
  return (
    <div className="space-y-4">
      <AdminPageHeader titleKey="admin.orders.manualTitle" />
      <ManualPhoneOrderForm />
    </div>
  );
}