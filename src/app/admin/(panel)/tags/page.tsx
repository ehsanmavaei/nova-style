import { prisma } from "@/server/db/prisma";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { TagsAdminPanel } from "@/components/admin/catalog/tags-admin-panel";
import { loadAdminRequestI18n } from "@/lib/i18n/admin-server-i18n";

export default async function AdminTagsPage() {
  await loadAdminRequestI18n();
  const tags = await prisma.tag.findMany({ orderBy: { name: "asc" } });
  return (
    <div className="space-y-6">
      <AdminPageHeader titleKey="admin.tags.title" />
      <TagsAdminPanel initial={tags.map((t) => ({ id: t.id, name: t.name, slug: t.slug }))} />
    </div>
  );
}