import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { FaqAdminPanel } from "@/components/admin/content/faq-admin-panel";
import { EnListFilter } from "@/components/admin/en-list-filter";
import { FAQ_EN_KEYS, translationEnStatus } from "@/lib/admin/entity-en-fields";
import type { EnCompletenessStatus } from "@/lib/admin/localized-content";
import { loadAdminRequestI18n } from "@/lib/i18n/admin-server-i18n";
import { prisma } from "@/server/db/prisma";
import { getAdminLocaleMode } from "@/server/admin/admin-locale-mode";

type Props = { searchParams: Promise<{ missingEn?: string }> };

export default async function AdminFaqPage({ searchParams }: Props) {
  await loadAdminRequestI18n();
  const { bilingual } = await getAdminLocaleMode();
  const missingEn = bilingual && (await searchParams).missingEn === "1";
  const items = await prisma.faq.findMany({
    where: missingEn ? { translations: { none: { locale: "en" } } } : undefined,
    orderBy: { sortOrder: "asc" },
    include: { translations: { where: { locale: "en" } } },
  });
  return (
    <div className="space-y-6">
      <AdminPageHeader titleKey="admin.faq.title" />
      <EnListFilter basePath="/admin/faq" missingEn={missingEn} />
      <FaqAdminPanel
        initial={items.map((f) => ({
          id: f.id,
          question: f.question,
          sortOrder: f.sortOrder,
          isPublished: f.isPublished,
          enStatus: translationEnStatus(f.translations[0] ?? null, FAQ_EN_KEYS) as EnCompletenessStatus,
        }))}
      />
    </div>
  );
}