import { loadAdminRequestI18n } from "@/lib/i18n/admin-server-i18n";
import { notFound } from "next/navigation";
import { prisma } from "@/server/db/prisma";
import { ProductForm } from "@/components/admin/catalog/product-form";
import { pickTranslationFields } from "@/lib/admin/entity-translations";

type Props = { params: Promise<{ id: string }> };

export default async function EditProductPage({ params }: Props) {
  await loadAdminRequestI18n();
  const id = (await params).id;
  const [product, categories, brands] = await Promise.all([
    prisma.product.findFirst({
      where: { id, deletedAt: null },
      include: {
        variants: { where: { deletedAt: null }, orderBy: { sortOrder: "asc" } },
        images: { orderBy: { sortOrder: "asc" }, include: { translations: true } },
        translations: true,
      },
    }),
    prisma.category.findMany({ where: { deletedAt: null, isActive: true }, orderBy: { name: "asc" } }),
    prisma.brand.findMany({ where: { deletedAt: null, isActive: true }, orderBy: { name: "asc" } }),
  ]);

  if (!product) {
    notFound();
  }

  return (
    <ProductForm
      categories={categories.map((c) => ({ id: c.id, name: c.name }))}
      brands={brands.map((b) => ({ id: b.id, name: b.name }))}
      initial={{
        id: product.id,
        name: product.name,
        slug: product.slug,
        primaryCategoryId: product.primaryCategoryId,
        brandId: product.brandId,
        status: product.status,
        scheduledAt: product.scheduledAt?.toISOString() ?? null,
        shortDescription: product.shortDescription ?? "",
        description: product.description ?? "",
        seoTitle: product.seoTitle ?? "",
        seoDescription: product.seoDescription ?? "",
        en: pickTranslationFields(product.translations, "en", [
          "name",
          "shortDescription",
          "description",
          "seoTitle",
          "seoDescription",
          "slug",
        ]),
        variants: product.variants.map((v) => ({
          id: v.id,
          sku: v.sku,
          price: v.price,
          salePrice: v.salePrice,
          onHand: v.onHand,
        })),
        images: product.images.map((i) => ({
          id: i.id,
          keyThumb: i.keyThumb,
          keyMd: i.keyMd,
          keyLg: i.keyLg,
          alt: i.alt,
          enAlt: pickTranslationFields(i.translations, "en", ["alt"]).alt ?? "",
          sortOrder: i.sortOrder,
        })),
      }}
    />
  );
}
