import { ProductStatus } from "@prisma/client";
import { describe, expect, it } from "vitest";
import { createProduct, updateProduct } from "@/server/catalog/products";
import { prisma } from "@/server/db/prisma";

describe("product EN translation sync", () => {
  it("saves EN row and clears it when EN payload is empty", async () => {
    const category = await prisma.category.findFirstOrThrow({ where: { deletedAt: null } });
    const slug = `en-sync-${Date.now()}`;
    const product = await createProduct({
      name: "تست ان",
      slug,
      primaryCategoryId: category.id,
      status: ProductStatus.DRAFT,
      variants: [{ sku: `SKU-${slug}`, price: 10_000, onHand: 1 }],
      en: { name: "EN Name", shortDescription: "Short" },
    });
    const en = await prisma.productTranslation.findUnique({
      where: { productId_locale: { productId: product.id, locale: "en" } },
    });
    expect(en?.name).toBe("EN Name");

    const variant = product.variants[0];
    if (!variant) throw new Error("expected variant");
    await updateProduct(product.id, {
      name: product.name,
      primaryCategoryId: category.id,
      status: ProductStatus.DRAFT,
      variants: [{ id: variant.id, sku: variant.sku, price: 10_000, onHand: 1 }],
      en: {},
    });
    const gone = await prisma.productTranslation.findUnique({
      where: { productId_locale: { productId: product.id, locale: "en" } },
    });
    expect(gone).toBeNull();
    await prisma.product.delete({ where: { id: product.id } });
  });
});