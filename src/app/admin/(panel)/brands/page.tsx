import { prisma } from "@/server/db/prisma";
import { t } from "@/lib/i18n";
import { Card } from "@/components/ui/card";
import { SimpleEntityForm } from "@/components/admin/catalog/simple-entity-form";

export default async function AdminBrandsPage() {
  const brands = await prisma.brand.findMany({
    where: { deletedAt: null },
    orderBy: { name: "asc" },
  });

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold text-gray-900">{t("catalog.brands.title")}</h1>
      <div className="grid gap-4 lg:grid-cols-2">
        <SimpleEntityForm
          title={t("catalog.brands.add")}
          nameLabel={t("catalog.brands.name")}
          slugLabel={t("catalog.brands.slug")}
          addLabel={t("catalog.brands.add")}
          apiPath="/api/admin/brands"
        />
        <Card className="overflow-x-auto p-0">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100 text-start text-gray-600">
                <th className="p-3">{t("catalog.brands.name")}</th>
                <th className="p-3">{t("catalog.brands.slug")}</th>
              </tr>
            </thead>
            <tbody>
              {brands.map((b) => (
                <tr key={b.id} className="border-b border-gray-50">
                  <td className="p-3">{b.name}</td>
                  <td className="p-3" dir="ltr">
                    {b.slug}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      </div>
    </div>
  );
}
