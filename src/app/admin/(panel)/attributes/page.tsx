import { prisma } from "@/server/db/prisma";
import { t } from "@/lib/i18n";
import { AttributesAdminPanel } from "@/components/admin/catalog/attributes-admin-panel";
import { getAdminRscI18n } from "@/lib/i18n/admin-server-i18n";

export default async function AdminAttributesPage() {
  const { st, locale, money, qty, date } = await getAdminRscI18n();
  const attributes = await prisma.attribute.findMany({
    orderBy: { sortOrder: "asc" },
    include: { values: { orderBy: { sortOrder: "asc" } } },
  });

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold text-gray-900">{st("catalog.attributes.title")}</h1>
      <AttributesAdminPanel
        initial={attributes.map((a) => ({
          id: a.id,
          name: a.name,
          slug: a.slug,
          values: a.values.map((v) => ({ id: v.id, value: v.value, slug: v.slug })),
        }))}
      />
    </div>
  );
}
