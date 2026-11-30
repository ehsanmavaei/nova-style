import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { ShippingAdminPanel } from "@/components/admin/content/shipping-admin-panel";
import { loadAdminRequestI18n } from "@/lib/i18n/admin-server-i18n";
import { prisma } from "@/server/db/prisma";

export default async function AdminShippingPage() {
  await loadAdminRequestI18n();
  const [methods, zones] = await Promise.all([
    prisma.shippingMethod.findMany({ orderBy: { sortOrder: "asc" } }),
    prisma.shippingZone.findMany({ orderBy: { name: "asc" } }),
  ]);
  return (
    <div className="space-y-6">
      <AdminPageHeader titleKey="admin.shipping.title" />
      <ShippingAdminPanel
        methods={methods.map((m) => ({ id: m.id, name: m.name, isActive: m.isActive }))}
        zones={zones.map((z) => ({ id: z.id, name: z.name }))}
      />
    </div>
  );
}