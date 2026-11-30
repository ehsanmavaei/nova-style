import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { DiscountsAdminPanel } from "@/components/admin/content/discounts-admin-panel";
import { loadAdminRequestI18n } from "@/lib/i18n/admin-server-i18n";
import { prisma } from "@/server/db/prisma";

export default async function AdminDiscountsPage() {
  await loadAdminRequestI18n();
  const items = await prisma.discount.findMany({ orderBy: { startsAt: "desc" } });
  return (
    <div className="space-y-6">
      <AdminPageHeader titleKey="admin.discounts.title" />
      <DiscountsAdminPanel
        initial={items.map((d) => ({
          id: d.id,
          name: d.name,
          code: d.code,
          kind: d.kind,
          value: d.value,
          isActive: d.isActive,
        }))}
      />
    </div>
  );
}