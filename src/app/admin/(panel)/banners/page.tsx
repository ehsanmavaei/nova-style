import { AdminBannersForm } from "@/components/admin/admin-banners-form";
import { t } from "@/lib/i18n";

export default function AdminBannersPage() {
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">{t("admin.content.banners.title")}</h1>
      <AdminBannersForm />
    </div>
  );
}
