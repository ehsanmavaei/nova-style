/**
 * Regenerate thumb/md/lg/(xl) from the largest stored variant for each product image and category.
 * Cannot add detail that was lost when the source was downscaled — those need a fresh upload from the original file.
 */
import "dotenv/config";

import { prisma } from "../src/server/db/prisma";
import { getObjectBuffer, headObject, ObjectNotFoundError } from "../src/lib/storage";
import { categoryImageVariantKeys } from "../src/lib/catalog/category-image-url";
import {
  reprocessImageVariants,
  sampleVariantStats,
  VARIANT_LONG_EDGE,
  WEBP_QUALITY,
} from "../src/server/storage/image-pipeline";

async function loadLargestVariantBuffer(keys: string[]): Promise<{ buffer: Buffer; sourceKey: string } | null> {
  for (const key of keys) {
    try {
      await headObject(key);
      const buffer = await getObjectBuffer(key);
      return { buffer, sourceKey: key };
    } catch (e) {
      if (!(e instanceof ObjectNotFoundError)) throw e;
    }
  }
  return null;
}

function productSourceKeys(thumb: string, md: string, lg: string) {
  const xl = lg.replace(/lg\.webp$/, "xl.webp");
  return [xl, lg, md, thumb];
}

async function benchmarkSample() {
  const sharp = (await import("sharp")).default;
  const buf = await sharp({
    create: { width: 2000, height: 2000, channels: 3, background: { r: 40, g: 90, b: 160 } },
  })
    .png()
    .toBuffer();

  async function legacyRow(label: string, longEdge: number) {
    const out = await sharp(buf)
      .rotate()
      .resize({ width: longEdge, height: longEdge, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 82 })
      .toBuffer();
    const m = await sharp(out).metadata();
    console.log(`| ${label} (legacy) | ${m.width}×${m.height} | ${(out.length / 1024).toFixed(1)} KB |`);
  }

  console.log("\n| Variant | pixels | file size |");
  console.log("| --- | --- | --- |");
  await legacyRow("thumb", 200);
  await legacyRow("md", 600);
  await legacyRow("lg", 1200);

  const stats = await sampleVariantStats(buf);
  for (const row of stats) {
    console.log(`| ${row.variant} (new) | ${row.pixels} | ${(row.bytes / 1024).toFixed(1)} KB |`);
  }
}

async function main() {
  const args = process.argv.slice(2);
  if (args.includes("--benchmark")) {
    await benchmarkSample();
    await prisma.$disconnect();
    return;
  }
  const sampleMode = args.includes("--sample");
  const dryRun = args.includes("--dry-run");

  console.log("=== Image reprocess ===");
  console.log(
    `Target variants: thumb ${VARIANT_LONG_EDGE.thumb}px q${WEBP_QUALITY.thumb}, md ${VARIANT_LONG_EDGE.md}px q${WEBP_QUALITY.md}, lg ${VARIANT_LONG_EDGE.lg}px q${WEBP_QUALITY.lg}, xl ${VARIANT_LONG_EDGE.xl}px (if source > lg)`,
  );

  const needsReupload: string[] = [];
  let productOk = 0;
  let categoryOk = 0;

  const productImages = await prisma.productImage.findMany({
    select: { id: true, keyThumb: true, keyMd: true, keyLg: true, productId: true },
  });

  for (const img of productImages) {
    const keys = productSourceKeys(img.keyThumb, img.keyMd, img.keyLg);
    const loaded = await loadLargestVariantBuffer(keys);
    if (!loaded) {
      needsReupload.push(`product image ${img.id} (no objects in storage)`);
      continue;
    }

    const meta = await import("sharp").then((s) => s.default(loaded.buffer).metadata());
    const long = Math.max(meta.width ?? 0, meta.height ?? 0);
    if (long < 400) {
      needsReupload.push(`product image ${img.id} (largest variant only ${long}px — re-upload original)`);
    }

    if (sampleMode && productOk === 0) {
      console.log("\n--- Sample before (from stored source) ---");
      const before = await sampleVariantStats(loaded.buffer);
      for (const row of before) {
        console.log(`  ${row.variant}: ${row.pixels}, ${(row.bytes / 1024).toFixed(1)} KB (re-encoded preview from source)`);
      }
    }

    if (!dryRun) {
      await reprocessImageVariants(loaded.buffer, img.keyThumb);
    }
    productOk++;
  }

  const categories = await prisma.category.findMany({
    where: { imageKey: { not: null } },
    select: { id: true, slug: true, imageKey: true },
  });

  for (const cat of categories) {
    const imageKey = cat.imageKey!.trim();
    const keys = [...categoryImageVariantKeys(imageKey)].reverse();
    const loaded = await loadLargestVariantBuffer(keys);
    if (!loaded) {
      needsReupload.push(`category ${cat.slug} (no objects in storage)`);
      continue;
    }

    const thumbKey = imageKey.endsWith("/thumb.webp")
      ? imageKey
      : imageKey.replace(/\/(md|lg|xl)\.webp$/, "/thumb.webp");

    if (!dryRun) {
      await reprocessImageVariants(loaded.buffer, thumbKey);
    }
    categoryOk++;
  }

  console.log(`\nReprocessed product images: ${productOk}${dryRun ? " (dry run)" : ""}`);
  console.log(`Reprocessed category images: ${categoryOk}${dryRun ? " (dry run)" : ""}`);

  if (needsReupload.length) {
    console.log("\n⚠ Re-upload from original file recommended:");
    for (const line of needsReupload) console.log(`  - ${line}`);
  } else {
    console.log("\nNo flagged assets; run with --sample on a fresh upload to compare sizes.");
  }

  console.log(
    "\nNote: Images that were previously cropped/exported at ~1200px and stored as lg cannot be sharpened beyond that — replace via admin crop from a high-res original.",
  );
}

main()
  .then(() => prisma.$disconnect())
  .catch((e) => {
    console.error(e);
    void prisma.$disconnect();
    process.exit(1);
  });