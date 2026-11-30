import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { PagesAdminPanel } from "@/components/admin/content/pages-admin-panel";
import { loadAdminRequestI18n } from "@/lib/i18n/admin-server-i18n";
import { prisma } from "@/server/db/prisma";

export default async function AdminPagesPage() {
  await loadAdminRequestI18n();
  const pages = await prisma.page.findMany({ orderBy: { title: "asc" } });
  return (
    <div className="space-y-6">
      <AdminPageHeader titleKey="admin.pages.title" />
      <PagesAdminPanel
        initial={pages.map((p) => ({
          id: p.id,
          title: p.title,
          slug: p.slug,
          isPublished: p.isPublished,
        }))}
      />
    </div>
  );
}