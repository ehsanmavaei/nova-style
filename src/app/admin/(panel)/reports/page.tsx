import { t } from "@/lib/i18n";
import { ReportsPanel } from "@/components/admin/reports/reports-panel";

export default function AdminReportsPage() {
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-gray-900">{t("admin.reports.title")}</h1>
      <ReportsPanel />
    </div>
  );
}
