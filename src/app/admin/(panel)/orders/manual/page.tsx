import { ManualPhoneOrderForm } from "@/components/admin/manual-phone-order-form";
import { t } from "@/lib/i18n";

export default function ManualOrderPage() {
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">{t("admin.orders.manualTitle")}</h1>
      <ManualPhoneOrderForm />
    </div>
  );
}
