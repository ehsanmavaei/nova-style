import { prisma } from "@/server/db/prisma";
import type { CsvValidationContext } from "./validate";

export async function loadCsvValidationContext(zipFileNames: Set<string> | null): Promise<CsvValidationContext> {
  const [categories, brands, attributes, skus] = await Promise.all([
    prisma.category.findMany({ where: { deletedAt: null }, select: { slug: true } }),
    prisma.brand.findMany({ where: { deletedAt: null }, select: { slug: true } }),
    prisma.attribute.findMany({ include: { values: true } }),
    prisma.productVariant.findMany({ where: { deletedAt: null }, select: { sku: true } }),
  ]);

  const attributeValueSlugs = new Map<string, Set<string>>();
  for (const a of attributes) {
    attributeValueSlugs.set(a.slug, new Set(a.values.map((v) => v.slug)));
  }

  return {
    categorySlugs: new Set(categories.map((c) => c.slug)),
    brandSlugs: new Set(brands.map((b) => b.slug)),
    attributeSlugs: new Set(attributes.map((a) => a.slug)),
    attributeValueSlugs,
    existingSkus: new Set(skus.map((s) => s.sku)),
    zipFileNames,
  };
}
