import { t } from "@/lib/i18n";
import { ActivityPanel } from "@/components/admin/activity/activity-panel";

export default function AdminActivityPage() {
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-gray-900">{t("admin.activity.title")}</h1>
      <ActivityPanel />
    </div>
  );
}
