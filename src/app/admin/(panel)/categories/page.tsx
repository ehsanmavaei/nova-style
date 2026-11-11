import { prisma } from "@/server/db/prisma";
import { t } from "@/lib/i18n";
import { Card } from "@/components/ui/card";
import { SimpleEntityForm } from "@/components/admin/catalog/simple-entity-form";

export default async function AdminCategoriesPage() {
  const categories = await prisma.category.findMany({
    where: { deletedAt: null },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    include: { parent: { select: { name: true } } },
  });

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold text-gray-900">{t("catalog.categories.title")}</h1>
      <div className="grid gap-4 lg:grid-cols-2">
        <SimpleEntityForm
          title={t("catalog.categories.add")}
          nameLabel={t("catalog.categories.name")}
          slugLabel={t("catalog.categories.slug")}
          addLabel={t("catalog.categories.add")}
          apiPath="/api/admin/categories"
        />
        <Card className="overflow-x-auto p-0">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100 text-start text-gray-600">
                <th className="p-3">{t("catalog.categories.name")}</th>
                <th className="p-3">{t("catalog.categories.slug")}</th>
                <th className="p-3">{t("catalog.categories.parent")}</th>
              </tr>
            </thead>
            <tbody>
              {categories.map((c) => (
                <tr key={c.id} className="border-b border-gray-50">
                  <td className="p-3">{c.name}</td>
                  <td className="p-3" dir="ltr">
                    {c.slug}
                  </td>
                  <td className="p-3">{c.parent?.name ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      </div>
    </div>
  );
}
