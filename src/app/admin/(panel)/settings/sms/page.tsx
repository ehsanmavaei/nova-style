import { SmsTemplatesAdminPanel } from "@/components/admin/sms-templates-admin-panel";
import { getAdminRscI18n } from "@/lib/i18n/admin-server-i18n";
import { prisma } from "@/server/db/prisma";

export default async function AdminSmsTemplatesPage() {
  const { st } = await getAdminRscI18n();
  const items = await prisma.smsTemplate.findMany({
    orderBy: { event: "asc" },
    include: { translations: true },
  });
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-gray-900">{st("admin.sms.title")}</h1>
      <p className="text-sm text-gray-600">{st("admin.sms.description")}</p>
      <SmsTemplatesAdminPanel initial={items} />
    </div>
  );
}