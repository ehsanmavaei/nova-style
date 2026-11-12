/**
 * One-time upload from a production `storage/` directory into the bucket (unprefixed keys).
 * Do NOT point this at locally regenerated ./storage — use production files or an rsync copy.
 *
 * Usage:
 *   npx tsx --env-file=.env scripts/migrate-images-to-s3.ts /path/to/storage [--dry-run] [--verify-only]
 */
import { createReadStream } from "node:fs";
import { readdir, stat } from "node:fs/promises";
import path from "node:path";
import { collectReferencedMediaKeys } from "../src/lib/media-keys";
import { contentTypeFromKey, getS3Client, validateStorageEnv } from "../src/lib/storage";
import { prisma } from "../src/server/db/prisma";

const CONCURRENCY = 8;
const MAX_RETRIES = 3;

type Job = { abs: string; key: string };

async function walk(dir: string, root: string): Promise<Job[]> {
  const jobs: Job[] = [];
  const entries = await readdir(dir, { withFileTypes: true });
  for (const entry of entries) {
    const abs = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      jobs.push(...(await walk(abs, root)));
    } else if (entry.isFile()) {
      const rel = path.relative(root, abs).replace(/\\/g, "/");
      jobs.push({ abs, key: rel });
    }
  }
  return jobs;
}

async function readFileBuffer(abs: string): Promise<Buffer> {
  const chunks: Buffer[] = [];
  await new Promise<void>((resolve, reject) => {
    createReadStream(abs)
      .on("data", (chunk) => chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)))
      .on("error", reject)
      .on("end", () => resolve());
  });
  return Buffer.concat(chunks);
}

async function headUnprefixed(key: string): Promise<{ size: number } | null> {
  const client = getS3Client();
  const bucket = process.env.S3_BUCKET!.trim();
  const { HeadObjectCommand } = await import("@aws-sdk/client-s3");
  try {
    const res = await client.send(
      new HeadObjectCommand({ Bucket: bucket, Key: key }),
    );
    return { size: res.ContentLength ?? 0 };
  } catch (error) {
    const e = error as { name?: string; $metadata?: { httpStatusCode?: number } };
    if (e.name === "NotFound" || e.name === "NoSuchKey" || e.$metadata?.httpStatusCode === 404) {
      return null;
    }
    throw error;
  }
}

async function putUnprefixed(key: string, body: Buffer, contentType: string): Promise<void> {
  const client = getS3Client();
  const { PutObjectCommand } = await import("@aws-sdk/client-s3");
  await client.send(
    new PutObjectCommand({
      Bucket: process.env.S3_BUCKET!.trim(),
      Key: key,
      Body: body,
      ContentType: contentType,
    }),
  );
}

async function uploadOne(job: Job, dryRun: boolean): Promise<"uploaded" | "skipped" | "failed"> {
  const localSize = (await stat(job.abs)).size;
  for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
    try {
      const existing = await headUnprefixed(job.key);
      if (existing && existing.size === localSize) {
        return "skipped";
      }
      if (dryRun) {
        console.log(`[dry-run] would upload ${job.key} (${localSize} bytes)`);
        return "uploaded";
      }
      const body = await readFileBuffer(job.abs);
      await putUnprefixed(job.key, body, contentTypeFromKey(job.key));
      return "uploaded";
    } catch (error) {
      if (attempt === MAX_RETRIES) {
        console.error(`failed ${job.key}:`, error);
        return "failed";
      }
      await new Promise((r) => setTimeout(r, 500 * attempt));
    }
  }
  return "failed";
}

async function runPool(jobs: Job[], dryRun: boolean): Promise<{ uploaded: number; skipped: number; failed: number }> {
  let uploaded = 0;
  let skipped = 0;
  let failed = 0;
  let index = 0;

  async function worker(): Promise<void> {
    while (index < jobs.length) {
      const i = index++;
      const result = await uploadOne(jobs[i]!, dryRun);
      if (result === "uploaded") uploaded++;
      else if (result === "skipped") skipped++;
      else failed++;
    }
  }

  await Promise.all(Array.from({ length: CONCURRENCY }, () => worker()));
  return { uploaded, skipped, failed };
}

async function verifyDatabaseKeys(): Promise<string[]> {
  const keys = await collectReferencedMediaKeys();
  const missing: string[] = [];
  for (const key of keys) {
    const exists = await headUnprefixed(key);
    if (!exists) missing.push(key);
  }
  return missing;
}

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const dryRun = args.includes("--dry-run");
  const verifyOnly = args.includes("--verify-only");
  const source = args.find((a) => !a.startsWith("--"));

  validateStorageEnv();

  if (process.env.S3_PREFIX?.trim()) {
    console.warn("warn: S3_PREFIX is set; migration uploads unprefixed keys (production paths).");
  }

  let summary = { uploaded: 0, skipped: 0, failed: 0 };

  if (!verifyOnly) {
    if (!source) {
      console.error("Usage: migrate-images-to-s3.ts <source-storage-dir> [--dry-run] [--verify-only]");
      process.exit(1);
    }
    const root = path.resolve(source);
    const jobs = await walk(root, root);
    console.log(`source=${root} files=${jobs.length} dryRun=${dryRun}`);
    summary = await runPool(jobs, dryRun);
    console.log(`upload summary: uploaded=${summary.uploaded} skipped=${summary.skipped} failed=${summary.failed}`);
  }

  const missing = await verifyDatabaseKeys();
  if (missing.length) {
    console.error(`verify: ${missing.length} DB-referenced keys missing in bucket`);
    for (const key of missing.slice(0, 50)) console.error(`  missing: ${key}`);
    if (missing.length > 50) console.error(`  ... and ${missing.length - 50} more`);
  } else {
    console.log("verify: all DB-referenced keys present");
  }

  await prisma.$disconnect();

  const exitCode = summary.failed > 0 || missing.length > 0 ? 1 : 0;
  process.exit(exitCode);
}

main().catch(async (error) => {
  console.error(error);
  await prisma.$disconnect();
  process.exit(1);
});
