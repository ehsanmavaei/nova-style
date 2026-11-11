import { unstable_cache } from "next/cache";
import { ProductStatus } from "@prisma/client";
import { prisma } from "@/server/db/prisma";

async function loadStoreProductUncached(slug: string) {
  const product = await prisma.product.findFirst({
    where: { slug, deletedAt: null, status: ProductStatus.PUBLISHED },
    include: {
      brand: { select: { name: true, slug: true } },
      primaryCategory: { select: { name: true, slug: true } },
      categories: { include: { category: { select: { name: true, slug: true } } } },
      images: { orderBy: { sortOrder: "asc" } },
      variants: {
        where: { deletedAt: null, isActive: true },
        orderBy: { sortOrder: "asc" },
        include: {
          values: { include: { attributeValue: { include: { attribute: true } } } },
        },
      },
    },
  });
  return product;
}

export function loadStoreProduct(slug: string) {
  if (process.env.VITEST === "true") return loadStoreProductUncached(slug);
  return unstable_cache(
    () => loadStoreProductUncached(slug),
    ["store-product-v1", slug],
    { revalidate: 300, tags: [`product:${slug}`] },
  )();
}
