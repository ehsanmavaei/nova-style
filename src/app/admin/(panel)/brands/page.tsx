import { prisma } from "@/server/db/prisma";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { CatalogEntityAdminPanel } from "@/components/admin/catalog/catalog-entity-admin-panel";
import { EnListFilter } from "@/components/admin/en-list-filter";
import { BRAND_EN_KEYS, translationEnStatus } from "@/lib/admin/entity-en-fields";
import type { EnCompletenessStatus } from "@/lib/admin/localized-content";
import { loadAdminRequestI18n } from "@/lib/i18n/admin-server-i18n";
import { getAdminLocaleMode } from "@/server/admin/admin-locale-mode";

type Props = { searchParams: Promise<{ missingEn?: string }> };

export default async function AdminBrandsPage({ searchParams }: Props) {
  await loadAdminRequestI18n();
  const { bilingual } = await getAdminLocaleMode();
  const missingEn = bilingual && (await searchParams).missingEn === "1";
  const brands = await prisma.brand.findMany({
    where: {
      deletedAt: null,
      ...(missingEn ? { translations: { none: { locale: "en" } } } : {}),
    },
    orderBy: { name: "asc" },
    include: { translations: { where: { locale: "en" } } },
  });

  return (
    <div className="space-y-6">
      <AdminPageHeader titleKey="catalog.brands.title" />
      <EnListFilter basePath="/admin/brands" missingEn={missingEn} />
      <CatalogEntityAdminPanel
        kind="brand"
        rows={brands.map((b) => ({
          id: b.id,
          name: b.name,
          slug: b.slug,
          enStatus: translationEnStatus(b.translations[0] ?? null, BRAND_EN_KEYS) as EnCompletenessStatus,
        }))}
      />
    </div>
  );
}
