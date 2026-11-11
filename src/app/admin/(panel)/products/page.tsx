import Link from "next/link";
import { prisma } from "@/server/db/prisma";
import { t } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { mediaUrlFromKey } from "@/lib/media";

export default async function AdminProductsPage() {
  const products = await prisma.product.findMany({
    where: { deletedAt: null },
    orderBy: { updatedAt: "desc" },
    include: {
      primaryCategory: { select: { name: true } },
      images: { orderBy: { sortOrder: "asc" }, take: 1 },
      variants: { where: { deletedAt: null }, select: { sku: true, price: true } },
    },
    take: 100,
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-xl font-semibold text-gray-900">{t("catalog.products.title")}</h1>
        <div className="flex gap-2">
          <Link href="/admin/products/import">
            <Button variant="secondary">{t("admin.nav.importCsv")}</Button>
          </Link>
          <Link href="/admin/products/new">
            <Button>{t("catalog.products.new")}</Button>
          </Link>
        </div>
      </div>
      <Card className="overflow-x-auto p-0">
        {products.length === 0 ? (
          <p className="p-4 text-sm text-gray-600">{t("catalog.products.empty")}</p>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100 text-start text-gray-600">
                <th className="p-3"> </th>
                <th className="p-3">{t("catalog.products.name")}</th>
                <th className="p-3">{t("catalog.products.category")}</th>
                <th className="p-3">{t("catalog.products.status")}</th>
                <th className="p-3">{t("catalog.products.variants")}</th>
              </tr>
            </thead>
            <tbody>
              {products.map((p) => (
                <tr key={p.id} className="border-b border-gray-50 hover:bg-gray-50/80">
                  <td className="p-3">
                    {p.images[0] ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={mediaUrlFromKey(p.images[0].keyThumb)}
                        alt=""
                        className="h-10 w-10 rounded object-cover"
                      />
                    ) : (
                      <span className="inline-block h-10 w-10 rounded bg-gray-100" />
                    )}
                  </td>
                  <td className="p-3">
                    <Link href={`/admin/products/${p.id}`} className="text-[var(--color-primary)]">
                      {p.name}
                    </Link>
                    <div className="text-xs text-gray-500" dir="ltr">
                      {p.slug}
                    </div>
                  </td>
                  <td className="p-3">{p.primaryCategory.name}</td>
                  <td className="p-3">{p.status}</td>
                  <td className="p-3" dir="ltr">
                    {p.variants.length}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>
    </div>
  );
}
