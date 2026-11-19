/**
 * List storage objects with no matching key in the database.
 * Delete only with --confirm (still requires requireNonProduction).
 */
import "dotenv/config";

import { PrismaClient } from "@prisma/client";
import { deleteObject, listObjects } from "../src/lib/storage";
import { requireNonProduction } from "./lib/db-guard";

async function collectReferencedKeys(prisma: PrismaClient): Promise<Set<string>> {
  const keys = new Set<string>();

  const add = (k: string | null | undefined) => {
    if (k?.trim()) keys.add(k.trim());
  };

  const [productImages, categories, brands, banners, store, orderItems, reviewImages] = await Promise.all([
    prisma.productImage.findMany({
      select: { keyThumb: true, keyMd: true, keyLg: true },
    }),
    prisma.category.findMany({ select: { imageKey: true } }),
    prisma.brand.findMany({ select: { logoKey: true } }),
    prisma.banner.findMany({ select: { imageKey: true, mobileImageKey: true } }),
    prisma.storeSettings.findUnique({
      where: { id: 1 },
      select: { logoKey: true, faviconKey: true },
    }),
    prisma.orderItem.findMany({ select: { imageKey: true }, take: 500_000 }),
    prisma.reviewImage.findMany({ select: { imageKey: true } }),
  ]);

  for (const row of productImages) {
    add(row.keyThumb);
    add(row.keyMd);
    add(row.keyLg);
  }
  for (const row of categories) add(row.imageKey);
  for (const row of brands) add(row.logoKey);
  for (const row of banners) {
    add(row.imageKey);
    add(row.mobileImageKey);
  }
  add(store?.logoKey);
  add(store?.faviconKey);
  for (const row of orderItems) add(row.imageKey);
  for (const row of reviewImages) add(row.imageKey);

  return keys;
}

function parseArgs(argv: string[]): boolean {
  return argv.includes("--confirm");
}

async function main(): Promise<void> {
  const confirmDelete = parseArgs(process.argv.slice(2));

  await requireNonProduction({ confirm: confirmDelete });

  const prisma = new PrismaClient();
  try {
    const referenced = await collectReferencedKeys(prisma);
    console.log(`Referenced keys in DB: ${referenced.size}`);

    const objects = await listObjects("");
    const orphans = objects.filter((o) => !referenced.has(o.key));

    console.log(`Total objects in bucket prefix: ${objects.length}`);
    console.log(`Orphan candidates: ${orphans.length}`);
    for (const o of orphans.slice(0, 500)) {
      console.log(`  ${o.key} (${o.size} bytes)`);
    }
    if (orphans.length > 500) {
      console.log(`  ... and ${orphans.length - 500} more`);
    }

    if (!confirmDelete) {
      console.log("List only. Re-run with --confirm to delete orphans (after review).");
      return;
    }

    let deleted = 0;
    for (const o of orphans) {
      await deleteObject(o.key);
      deleted += 1;
    }
    console.log(`Deleted ${deleted} orphan objects.`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});