import { prisma } from "@/server/db/prisma";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { CategoriesAdminPanel } from "@/components/admin/catalog/categories-admin-panel";
import { loadAdminRequestI18n } from "@/lib/i18n/admin-server-i18n";

export default async function AdminCategoriesPage() {
  await loadAdminRequestI18n();
  const categories = await prisma.category.findMany({
    where: { deletedAt: null },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    include: { parent: { select: { name: true } } },
  });

  return (
    <div className="space-y-6">
      <AdminPageHeader titleKey="catalog.categories.title" />
      <CategoriesAdminPanel
        parentOptions={categories.map((c) => ({ id: c.id, name: c.name }))}
        initialRows={categories.map((c) => ({
          id: c.id,
          name: c.name,
          slug: c.slug,
          parentId: c.parentId,
          parentName: c.parent?.name ?? null,
          sortOrder: c.sortOrder,
          imageKey: c.imageKey,
          iconName: c.iconName,
          showInHomeStripWhenEmpty: c.showInHomeStripWhenEmpty,
          showInHomeCards: c.showInHomeCards,
          isActive: c.isActive,
        }))}
      />
    </div>
  );
}