/**
 * Copy production objects (unprefixed keys) into the dev prefix (S3_PREFIX, e.g. dev/).
 * Requires DATABASE_URL and S3_* with S3_PREFIX set for local dev.
 *
 * Usage: npx tsx --env-file=.env scripts/sync-dev-from-s3.ts [--dry-run]
 */
import { collectReferencedMediaKeys } from "../src/lib/media-keys";
import {
  copyObjectFromUnprefixedSource,
  getS3Prefix,
  headObject,
  ObjectNotFoundError,
  validateStorageEnv,
} from "../src/lib/storage";
import { prisma } from "../src/server/db/prisma";

async function main(): Promise<void> {
  const dryRun = process.argv.includes("--dry-run");
  validateStorageEnv();
  const prefix = getS3Prefix();
  if (!prefix) {
    console.error("S3_PREFIX must be set (e.g. dev/) so dev objects stay isolated from production.");
    process.exit(1);
  }

  const keys = await collectReferencedMediaKeys();
  let copied = 0;
  let skipped = 0;
  let failed = 0;
  let missingSource = 0;

  for (const dbKey of keys) {
    try {
      await headObject(dbKey);
      skipped++;
      continue;
    } catch (error) {
      if (!(error instanceof ObjectNotFoundError)) throw error;
    }

    if (dryRun) {
      console.log(`[dry-run] would copy ${dbKey} -> ${prefix}${dbKey}`);
      copied++;
      continue;
    }

    try {
      await copyObjectFromUnprefixedSource(dbKey, dbKey);
      copied++;
    } catch (error) {
      console.error(`copy failed ${dbKey}:`, error);
      missingSource++;
      failed++;
    }
  }

  console.log(`sync summary: copied=${copied} skipped=${skipped} missing_source=${missingSource} failed=${failed}`);
  await prisma.$disconnect();
  process.exit(failed > 0 ? 1 : 0);
}

main().catch(async (error) => {
  console.error(error);
  await prisma.$disconnect();
  process.exit(1);
});
