import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { FaqAdminPanel } from "@/components/admin/content/faq-admin-panel";
import { loadAdminRequestI18n } from "@/lib/i18n/admin-server-i18n";
import { prisma } from "@/server/db/prisma";

export default async function AdminFaqPage() {
  await loadAdminRequestI18n();
  const items = await prisma.faq.findMany({ orderBy: { sortOrder: "asc" } });
  return (
    <div className="space-y-6">
      <AdminPageHeader titleKey="admin.faq.title" />
      <FaqAdminPanel
        initial={items.map((f) => ({
          id: f.id,
          question: f.question,
          sortOrder: f.sortOrder,
          isPublished: f.isPublished,
        }))}
      />
    </div>
  );
}