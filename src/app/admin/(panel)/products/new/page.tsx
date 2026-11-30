import { loadAdminRequestI18n } from "@/lib/i18n/admin-server-i18n";
import { prisma } from "@/server/db/prisma";
import { ProductForm } from "@/components/admin/catalog/product-form";
import { ProductStatus } from "@prisma/client";

export default async function NewProductPage() {
  await loadAdminRequestI18n();
  const [categories, brands] = await Promise.all([
    prisma.category.findMany({ where: { deletedAt: null, isActive: true }, orderBy: { name: "asc" } }),
    prisma.brand.findMany({ where: { deletedAt: null, isActive: true }, orderBy: { name: "asc" } }),
  ]);

  const defaultCategory = categories[0]?.id ?? "";

  return (
    <ProductForm
      categories={categories.map((c) => ({ id: c.id, name: c.name }))}
      brands={brands.map((b) => ({ id: b.id, name: b.name }))}
      initial={{
        name: "",
        slug: "",
        primaryCategoryId: defaultCategory,
        brandId: null,
        status: ProductStatus.DRAFT,
        shortDescription: "",
        description: "",
        seoTitle: "",
        seoDescription: "",
        en: {},
        variants: [{ sku: "", price: 0, salePrice: null, onHand: 0 }],
      }}
    />
  );
}
