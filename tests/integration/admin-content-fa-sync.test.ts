import { describe, expect, it } from "vitest";
import { prisma } from "@/server/db/prisma";
import { upsertCategoryFaTranslation } from "@/server/content/sync-fa";
import { mapCategoryForStorefront } from "@/server/content/category-map";

describe("admin FA content sync", () => {
  it("category rename in admin base row reflects on storefront via FA translation", async () => {
    const suffix = `fa-sync-${Date.now()}`;
    const created = await prisma.$transaction(async (tx) => {
      const row = await tx.category.create({
        data: {
          name: `دسته ${suffix}`,
          slug: `cat-${suffix}`,
          isActive: true,
        },
      });
      await upsertCategoryFaTranslation(tx, row);
      return row;
    });

    const renamed = `تغییر ${suffix}`;
    await prisma.$transaction(async (tx) => {
      const row = await tx.category.update({
        where: { id: created.id },
        data: { name: renamed },
      });
      await upsertCategoryFaTranslation(tx, row);
    });

    const loaded = await prisma.category.findUnique({
      where: { id: created.id },
      select: { id: true, slug: true, translations: { where: { locale: { in: ["fa"] } } } },
    });
    expect(loaded).toBeTruthy();
    const mapped = mapCategoryForStorefront(loaded!, loaded!.translations, "fa");
    expect(mapped.name).toBe(renamed);

    await prisma.category.delete({ where: { id: created.id } });
  });
});