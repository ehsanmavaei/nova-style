import { describe, expect, it } from "vitest";
import { prisma } from "@/server/db/prisma";
import { invalidateProduct } from "@/server/cache/invalidate-product";
import { loadProductSummaryUncached } from "@/server/storefront/product-summary";

describe("product cache invalidation", () => {
  it("reflects admin price change after invalidateProduct", async () => {
    const product = await prisma.product.findFirst({
      where: { slug: "pirahan-astin-boland-mardane", deletedAt: null },
      include: { variants: { take: 1, orderBy: { sortOrder: "asc" } } },
    });
    const variant = product?.variants[0];
    expect(variant).toBeTruthy();
    const variantId = variant!.id;
    const original = variant!.price;
    const next = original + 11_000;
    await prisma.productVariant.update({ where: { id: variantId }, data: { price: next } });
    await invalidateProduct(product!.id, product!.slug);
    const summary = await loadProductSummaryUncached("pirahan-astin-boland-mardane");
    expect(summary?.variants.find((v) => v.id === variantId)?.unitPrice).toBe(next);
    await prisma.productVariant.update({ where: { id: variantId }, data: { price: original } });
    await invalidateProduct(product!.id, product!.slug);
  });
});
