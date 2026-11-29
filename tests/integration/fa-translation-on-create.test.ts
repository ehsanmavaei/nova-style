import { ProductStatus } from "@prisma/client";
import { describe, expect, it } from "vitest";
import { createProduct } from "@/server/catalog/products";
import { duplicateProduct } from "@/server/catalog/products";
import { importValidatedCatalog } from "@/server/catalog/csv/import";
import type { ParsedProductGroup } from "@/server/catalog/csv/validate";
import { prisma } from "@/server/db/prisma";

async function expectProductFaRow(productId: string) {
  const fa = await prisma.productTranslation.findUnique({
    where: { productId_locale: { productId, locale: "fa" } },
  });
  expect(fa, `FA translation for product ${productId}`).toBeTruthy();
  expect(fa!.name.length).toBeGreaterThan(0);
}

describe("FA translation row on entity create", () => {
  it("admin createProduct creates FA translation", async () => {
    const category = await prisma.category.findFirstOrThrow({ where: { deletedAt: null } });
    const slug = `fa-on-create-${Date.now()}`;
    const product = await createProduct({
      name: "محصول تست",
      slug,
      primaryCategoryId: category.id,
      status: ProductStatus.DRAFT,
      variants: [{ sku: `SKU-${slug}`, price: 100_000, onHand: 1 }],
    });
    await expectProductFaRow(product.id);
    await prisma.product.delete({ where: { id: product.id } });
  });

  it("duplicateProduct creates FA translation on copy", async () => {
    const source = await prisma.product.findFirstOrThrow({
      where: { slug: "shomiz-linen-krem", deletedAt: null },
    });
    const copy = await duplicateProduct(source.id);
    expect(copy).toBeTruthy();
    await expectProductFaRow(copy!.id);
    await prisma.product.delete({ where: { id: copy!.id } });
  });

  it("CSV import creates FA translation", async () => {
    const category = await prisma.category.findFirstOrThrow({ where: { deletedAt: null } });
    const slug = `csv-fa-${Date.now()}`;
    const group: ParsedProductGroup = {
      productSlug: slug,
      productName: "آیتم CSV",
      categorySlug: category.slug,
      brandSlug: "",
      productStatus: ProductStatus.DRAFT,
      shortDescription: "",
      description: "",
      nameEn: "CSV EN",
      variants: [
        {
          line: 2,
          sku: `CSV-SKU-${slug}`,
          price: 50_000,
          salePrice: null,
          saleStartsAt: null,
          saleEndsAt: null,
          onHand: 1,
          options: {},
          images: [],
        },
      ],
    };
    await importValidatedCatalog([group], null);
    const product = await prisma.product.findFirstOrThrow({ where: { slug } });
    await expectProductFaRow(product.id);
    await prisma.product.delete({ where: { id: product.id } });
  });

  it("starter seed products have FA translation rows", async () => {
    const starter = await prisma.product.findFirstOrThrow({
      where: { slug: "shomiz-linen-krem", deletedAt: null },
    });
    await expectProductFaRow(starter.id);
  });
});