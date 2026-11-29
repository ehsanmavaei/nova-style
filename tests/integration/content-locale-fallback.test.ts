import { describe, expect, it } from "vitest";
import { localizeProductText, groupProductTranslations } from "@/server/content/product";
import { prisma } from "@/server/db/prisma";

describe("per-field EN to FA fallback", () => {
  it("uses FA shortDescription when EN shortDescription is null", async () => {
    const product = await prisma.product.findUnique({
      where: { slug: "shomiz-linen-krem" },
      include: { translations: { where: { locale: { in: ["en", "fa"] } } } },
    });
    expect(product).toBeTruthy();

    const enRow = product!.translations.find((t) => t.locale === "en");
    const faRow = product!.translations.find((t) => t.locale === "fa");
    expect(enRow).toBeTruthy();
    expect(faRow).toBeTruthy();

    const patchedEn = { ...enRow!, shortDescription: null };
    const grouped = groupProductTranslations(
      [faRow!, patchedEn].map((t) => ({ ...t, productId: product!.id })),
      "en",
    );
    const text = localizeProductText(product!.slug, "en", grouped.get(product!.id));
    expect(text.shortDescription).toBe(faRow!.shortDescription);
  });
});