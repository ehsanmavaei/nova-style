/**
 * Phase 8: quick read-layer timings on seeded DB (local dev).
 * Usage: npx tsx scripts/benchmark-storefront-read.ts
 */
process.env.VITEST = "true";
import { performance } from "node:perf_hooks";
import { prisma } from "@/server/db/prisma";
import { loadStoreProduct } from "@/server/storefront/product-page";
import { listProductsInCategory } from "@/server/storefront/catalog-listing";
import { searchProductsForStore } from "@/server/search/suggest";
const STARTER_PRIMARY_SLUG = "shomiz-linen-krem";

async function timeMs(label: string, fn: () => Promise<unknown>) {
  const start = performance.now();
  await fn();
  const ms = performance.now() - start;
  console.log(`${label}: ${ms.toFixed(1)}ms`);
  return ms;
}

async function main() {
  await prisma.$connect();
  const category = await prisma.category.findFirst({ where: { deletedAt: null, isActive: true }, select: { slug: true } });
  console.log("Storefront read benchmarks (single sample each locale)");
  for (const locale of ["fa", "en"] as const) {
    await timeMs(`PDP ${locale}`, () => loadStoreProduct(STARTER_PRIMARY_SLUG, locale));
    if (category) {
      await timeMs(`Category listing ${locale}`, () => listProductsInCategory(category.slug, { page: 1, pageSize: 12 }, locale));
    }
    await timeMs(`Search ${locale}`, () => searchProductsForStore("linen", locale, 1));
  }
  await prisma.$disconnect();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});