import { AdminHomepageSections } from "@/components/admin/admin-homepage-sections";
import { t } from "@/lib/i18n";

export default function AdminHomepagePage() {
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">{t("admin.content.homepage.title")}</h1>
      <AdminHomepageSections />
    </div>
  );
}
