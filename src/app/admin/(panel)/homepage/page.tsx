import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { AdminHomepageSections } from "@/components/admin/admin-homepage-sections";
import { loadAdminRequestI18n } from "@/lib/i18n/admin-server-i18n";

export default async function AdminHomepagePage() {
  await loadAdminRequestI18n();
  return (
    <div className="space-y-4">
      <AdminPageHeader titleKey="admin.content.homepage.title" />
      <AdminHomepageSections />
    </div>
  );
}