import { describe, expect, it } from "vitest";
import { duplicateProduct } from "@/server/catalog/products";
import { prisma } from "@/server/db/prisma";

describe("duplicateProduct translations", () => {
  it("copies FA and EN product and image translations", async () => {
    const source = await prisma.product.findFirst({
      where: { slug: "shomiz-linen-krem", deletedAt: null },
      include: { translations: true, images: { include: { translations: true } } },
    });
    expect(source).toBeTruthy();

    const copy = await duplicateProduct(source!.id);
    expect(copy).toBeTruthy();

    const rows = await prisma.productTranslation.findMany({
      where: { productId: copy!.id },
      orderBy: { locale: "asc" },
    });
    expect(rows.some((r) => r.locale === "fa")).toBe(true);
    const en = rows.find((r) => r.locale === "en");
    const sourceEn = source!.translations.find((t) => t.locale === "en");
    if (sourceEn) {
      expect(en).toBeTruthy();
      expect(en!.name).toBe(sourceEn.name);
      if (sourceEn.slug) {
        expect(en!.slug).toContain("-copy-");
      }
    }

    const imageRows = await prisma.productImageTranslation.count({
      where: { image: { productId: copy!.id } },
    });
    expect(imageRows).toBeGreaterThan(0);

    await prisma.product.delete({ where: { id: copy!.id } });
  });
});