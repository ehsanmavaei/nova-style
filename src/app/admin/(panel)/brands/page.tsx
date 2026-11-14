import { prisma } from "@/server/db/prisma";
import { t } from "@/lib/i18n";
import { PageHeader } from "@/components/ui/page-header";
import { CatalogEntityAdminPanel } from "@/components/admin/catalog/catalog-entity-admin-panel";

export default async function AdminBrandsPage() {
  const brands = await prisma.brand.findMany({
    where: { deletedAt: null },
    orderBy: { name: "asc" },
  });

  return (
    <div className="space-y-6">
      <PageHeader title={t("catalog.brands.title")} />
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
