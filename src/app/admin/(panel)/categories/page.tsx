import { prisma } from "@/server/db/prisma";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { CategoriesAdminPanel } from "@/components/admin/catalog/categories-admin-panel";
import { EnListFilter } from "@/components/admin/en-list-filter";
import { CATEGORY_EN_KEYS, translationEnStatus } from "@/lib/admin/entity-en-fields";
import type { EnCompletenessStatus } from "@/lib/admin/localized-content";
import { loadAdminRequestI18n } from "@/lib/i18n/admin-server-i18n";
import { getAdminLocaleMode } from "@/server/admin/admin-locale-mode";

type Props = { searchParams: Promise<{ missingEn?: string }> };

export default async function AdminCategoriesPage({ searchParams }: Props) {
  await loadAdminRequestI18n();
  const { bilingual } = await getAdminLocaleMode();
  const missingEn = bilingual && (await searchParams).missingEn === "1";
  const categories = await prisma.category.findMany({
    where: {
      deletedAt: null,
      ...(missingEn ? { translations: { none: { locale: "en" } } } : {}),
    },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    include: {
      parent: { select: { name: true } },
      translations: { where: { locale: "en" } },
    },
  });

  return (
    <div className="space-y-6">
      <AdminPageHeader titleKey="catalog.categories.title" />
      <EnListFilter basePath="/admin/categories" missingEn={missingEn} />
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
          enStatus: translationEnStatus(c.translations[0] ?? null, CATEGORY_EN_KEYS) as EnCompletenessStatus,
        }))}
      />
    </div>
  );
}