import { prisma } from "@/server/db/prisma";
import { t } from "@/lib/i18n";
import { PageHeader } from "@/components/ui/page-header";
import { CategoriesAdminPanel } from "@/components/admin/catalog/categories-admin-panel";

export default async function AdminCategoriesPage() {
  const categories = await prisma.category.findMany({
    where: { deletedAt: null },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    include: { parent: { select: { name: true } } },
  });

  return (
    <div className="space-y-6">
      <PageHeader title={t("catalog.categories.title")} />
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