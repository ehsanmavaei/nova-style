import { describe, expect, it } from "vitest";
import { runFaTranslationBackfillFromLegacy } from "@/server/content/backfill-fa-from-legacy";
import { prisma } from "@/server/db/prisma";

const ENTITY_FA_COUNTS: { label: string; base: () => Promise<number>; fa: () => Promise<number> }[] = [
  {
    label: "Product",
    base: () => prisma.product.count(),
    fa: () => prisma.productTranslation.count({ where: { locale: "fa" } }),
  },
  {
    label: "Category",
    base: () => prisma.category.count(),
    fa: () => prisma.categoryTranslation.count({ where: { locale: "fa" } }),
  },
  {
    label: "Brand",
    base: () => prisma.brand.count(),
    fa: () => prisma.brandTranslation.count({ where: { locale: "fa" } }),
  },
  {
    label: "Banner",
    base: () => prisma.banner.count(),
    fa: () => prisma.bannerTranslation.count({ where: { locale: "fa" } }),
  },
  {
    label: "MenuItem",
    base: () => prisma.menuItem.count(),
    fa: () => prisma.menuItemTranslation.count({ where: { locale: "fa" } }),
  },
];

describe("Phase 6 FA translation backfill", () => {
  it("restores deleted FA rows for all audited entities", async () => {
    const sampleProduct = await prisma.product.findFirst({ select: { id: true } });
    const sampleCategory = await prisma.category.findFirst({ select: { id: true } });
    expect(sampleProduct).toBeTruthy();
    expect(sampleCategory).toBeTruthy();

    await prisma.productTranslation.deleteMany({
      where: { productId: sampleProduct!.id, locale: "fa" },
    });
    await prisma.categoryTranslation.deleteMany({
      where: { categoryId: sampleCategory!.id, locale: "fa" },
    });

    await runFaTranslationBackfillFromLegacy();

    const productFa = await prisma.productTranslation.findFirst({
      where: { productId: sampleProduct!.id, locale: "fa" },
    });
    const categoryFa = await prisma.categoryTranslation.findFirst({
      where: { categoryId: sampleCategory!.id, locale: "fa" },
    });
    expect(productFa).toBeTruthy();
    expect(categoryFa).toBeTruthy();

    for (const row of ENTITY_FA_COUNTS) {
      const base = await row.base();
      const fa = await row.fa();
      expect(fa, row.label).toBeGreaterThanOrEqual(base);
    }
  });
});