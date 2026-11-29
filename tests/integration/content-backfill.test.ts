import { describe, expect, it } from "vitest";
import { prisma } from "@/server/db/prisma";

async function backfillMissingFaProductTranslations() {
  await prisma.$executeRaw`
    INSERT INTO "ProductTranslation" (
      "productId", "locale", "name", "shortDescription", "description", "seoTitle", "seoDescription", "normalizedName"
    )
    SELECT
      p.id, 'fa', p.name, p."shortDescription", p.description, p."seoTitle", p."seoDescription", COALESCE(p."normalizedName", '')
    FROM "Product" p
    WHERE NOT EXISTS (
      SELECT 1 FROM "ProductTranslation" t WHERE t."productId" = p.id AND t.locale = 'fa'
    )
  `;
}

describe("Phase 6 FA translation backfill", () => {
  it("has FA product translation for every product after backfill", async () => {
    await backfillMissingFaProductTranslations();
    const missing = await prisma.product.count({
      where: { translations: { none: { locale: "fa" } } },
    });
    expect(missing).toBe(0);
  });
});