import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { CsvImportForm } from "@/components/admin/catalog/csv-import-form";
import { loadAdminRequestI18n } from "@/lib/i18n/admin-server-i18n";

export default async function ProductImportPage() {
  await loadAdminRequestI18n();
  return (
    <div className="space-y-4">
      <AdminPageHeader titleKey="admin.nav.importCsv" />
      <CsvImportForm />
    </div>
  );
}