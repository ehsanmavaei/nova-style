import { prisma } from "@/server/db/prisma";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { CatalogEntityAdminPanel } from "@/components/admin/catalog/catalog-entity-admin-panel";
import { loadAdminRequestI18n } from "@/lib/i18n/admin-server-i18n";

export default async function AdminBrandsPage() {
  await loadAdminRequestI18n();
  const brands = await prisma.brand.findMany({
    where: { deletedAt: null },
    orderBy: { name: "asc" },
  });

  return (
    <div className="space-y-6">
      <AdminPageHeader titleKey="catalog.brands.title" />
      <CatalogEntityAdminPanel
        kind="brand"
        rows={brands.map((b) => ({
          id: b.id,
          name: b.name,
          slug: b.slug,
        }))}
      />
    </div>
  );
}
