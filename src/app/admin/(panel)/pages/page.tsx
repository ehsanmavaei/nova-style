import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { PagesAdminPanel } from "@/components/admin/content/pages-admin-panel";
import { EnListFilter } from "@/components/admin/en-list-filter";
import { PAGE_EN_KEYS, translationEnStatus } from "@/lib/admin/entity-en-fields";
import type { EnCompletenessStatus } from "@/lib/admin/localized-content";
import { loadAdminRequestI18n } from "@/lib/i18n/admin-server-i18n";
import { prisma } from "@/server/db/prisma";
import { getAdminLocaleMode } from "@/server/admin/admin-locale-mode";

type Props = { searchParams: Promise<{ missingEn?: string }> };

export default async function AdminPagesPage({ searchParams }: Props) {
  await loadAdminRequestI18n();
  const { bilingual } = await getAdminLocaleMode();
  const missingEn = bilingual && (await searchParams).missingEn === "1";
  const pages = await prisma.page.findMany({
    where: missingEn ? { translations: { none: { locale: "en" } } } : undefined,
    orderBy: { title: "asc" },
    include: { translations: { where: { locale: "en" } } },
  });
  return (
    <div className="space-y-6">
      <AdminPageHeader titleKey="admin.pages.title" />
      <EnListFilter basePath="/admin/pages" missingEn={missingEn} />
      <PagesAdminPanel
        initial={pages.map((p) => ({
          id: p.id,
          title: p.title,
          slug: p.slug,
          isPublished: p.isPublished,
          enStatus: translationEnStatus(p.translations[0] ?? null, PAGE_EN_KEYS) as EnCompletenessStatus,
        }))}
      />
    </div>
  );
}