import { prisma } from "@/server/db/prisma";
import { t } from "@/lib/i18n";
import { Card } from "@/components/ui/card";
import { SimpleEntityForm } from "@/components/admin/catalog/simple-entity-form";

export default async function AdminAttributesPage() {
  const attributes = await prisma.attribute.findMany({
    orderBy: { sortOrder: "asc" },
    include: { values: { orderBy: { sortOrder: "asc" } } },
  });

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold text-gray-900">{t("catalog.attributes.title")}</h1>
      <div className="grid gap-4 lg:grid-cols-2">
        <SimpleEntityForm
          title={t("catalog.attributes.add")}
          nameLabel={t("catalog.attributes.name")}
          slugLabel={t("catalog.attributes.slug")}
          addLabel={t("catalog.attributes.add")}
          apiPath="/api/admin/attributes"
        />
        <Card className="space-y-3 p-4">
          {attributes.map((a) => (
            <div key={a.id} className="border-b border-gray-100 pb-3 last:border-0">
              <div className="font-medium text-gray-900">
                {a.name}{" "}
                <span className="text-xs font-normal text-gray-500" dir="ltr">
                  ({a.slug})
                </span>
              </div>
              <div className="mt-1 flex flex-wrap gap-1 text-xs text-gray-600">
                {a.values.map((v) => (
                  <span key={v.id} className="rounded bg-gray-100 px-2 py-0.5" dir="ltr">
                    {v.slug}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </Card>
      </div>
    </div>
  );
}
