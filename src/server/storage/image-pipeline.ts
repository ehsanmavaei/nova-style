import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { contentTypeFromKey, putObject, validateStorageEnv } from "@/lib/storage";

export const VARIANT_LONG_EDGE = {
  thumb: 320,
  md: 800,
  lg: 1600,
  xl: 2400,
} as const;

export const WEBP_QUALITY = {
  thumb: 78,
  md: 82,
  lg: 82,
  xl: 82,
} as const;

export type ProcessedImageKeys = {
  keyThumb: string;
  keyMd: string;
  keyLg: string;
  keyXl?: string;
  width: number;
  height: number;
};

/** GitHub Actions CI: seed DB rows only; real uploads use server `.env` S3 on VPS. */
export function ciSeedSkipsS3Upload(): boolean {
  return process.env.CI === "1" && process.env.CI_SEED_SKIP_S3_UPLOAD === "1";
}

/** Write seed assets to `./storage` when S3 is absent or seed explicitly skips remote upload. */
export function seedUsesLocalDiskStorage(): boolean {
  if (process.env.SEED_LOCAL_STORAGE === "1") return true;
  if (ciSeedSkipsS3Upload()) return true;
  try {
    validateStorageEnv();
    return false;
  } catch {
    return true;
  }
}

async function writeLocalObject(key: string, body: Buffer): Promise<void> {
  const normalized = key.replace(/^\/+/, "").replace(/\\/g, "/");
  const file = path.join(process.cwd(), "storage", ...normalized.split("/"));
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, body);
}

export function imageVariantPaths(relDir: string) {
  const dir = relDir.replace(/\\/g, "/").replace(/^\/+|\/+$/g, "");
  return {
    keyThumb: `${dir}/thumb.webp`,
    keyMd: `${dir}/md.webp`,
    keyLg: `${dir}/lg.webp`,
    keyXl: `${dir}/xl.webp`,
  };
}

export function storageDirFromThumbKey(keyThumb: string): string {
  return keyThumb.replace(/\/thumb\.webp$/, "");
}

async function encodeWebpVariant(buffer: Buffer, longEdge: number, quality: number): Promise<Buffer> {
  return sharp(buffer)
    .rotate()
    .toColorspace("srgb")
    .resize({
      width: longEdge,
      height: longEdge,
      fit: "inside",
      withoutEnlargement: true,
      kernel: sharp.kernel.lanczos3,
    })
    .webp({ quality, effort: 4, smartSubsample: true })
    .toBuffer();
}

async function writeVariant(buffer: Buffer, longEdge: number, key: string, quality: number): Promise<void> {
  const out = await encodeWebpVariant(buffer, longEdge, quality);
  if (seedUsesLocalDiskStorage()) {
    await writeLocalObject(key, out);
    return;
  }
  await putObject(key, out, contentTypeFromKey(key));
}

export async function processAndStoreProductImage(
  buffer: Buffer,
  folder = "products",
  existingRelDir?: string,
): Promise<ProcessedImageKeys> {
  const meta = await sharp(buffer).metadata();
  const width = meta.width ?? 0;
  const height = meta.height ?? 0;
  const longOriginal = Math.max(width, height);

  const relDir =
    existingRelDir ??
    path
      .join(folder, randomUUID())
      .replace(/\\/g, "/");
  const keys = imageVariantPaths(relDir);

  await writeVariant(buffer, VARIANT_LONG_EDGE.thumb, keys.keyThumb, WEBP_QUALITY.thumb);
  await writeVariant(buffer, VARIANT_LONG_EDGE.md, keys.keyMd, WEBP_QUALITY.md);
  await writeVariant(buffer, VARIANT_LONG_EDGE.lg, keys.keyLg, WEBP_QUALITY.lg);

  let keyXl: string | undefined;
  if (longOriginal > VARIANT_LONG_EDGE.lg) {
    await writeVariant(buffer, VARIANT_LONG_EDGE.xl, keys.keyXl, WEBP_QUALITY.xl);
    keyXl = keys.keyXl;
  }

  return { keyThumb: keys.keyThumb, keyMd: keys.keyMd, keyLg: keys.keyLg, keyXl, width, height };
}

/** Regenerate variants in-place from a source buffer (reprocess / migration). */
export async function reprocessImageVariants(buffer: Buffer, thumbKey: string): Promise<ProcessedImageKeys> {
  const relDir = storageDirFromThumbKey(thumbKey);
  const folder = relDir.split("/")[0] ?? "products";
  return processAndStoreProductImage(buffer, folder, relDir);
}

export async function sampleVariantStats(
  buffer: Buffer,
): Promise<{ variant: string; pixels: string; bytes: number }[]> {
  const meta = await sharp(buffer).metadata();
  const width = meta.width ?? 0;
  const height = meta.height ?? 0;
  const longOriginal = Math.max(width, height);
  const rows: { variant: string; pixels: string; bytes: number }[] = [];

  async function row(label: string, longEdge: number, quality: number) {
    const out = await encodeWebpVariant(buffer, longEdge, quality);
    const m = await sharp(out).metadata();
    rows.push({
      variant: label,
      pixels: `${m.width ?? 0}×${m.height ?? 0}`,
      bytes: out.length,
    });
  }

  await row("thumb", VARIANT_LONG_EDGE.thumb, WEBP_QUALITY.thumb);
  await row("md", VARIANT_LONG_EDGE.md, WEBP_QUALITY.md);
  await row("lg", VARIANT_LONG_EDGE.lg, WEBP_QUALITY.lg);
  if (longOriginal > VARIANT_LONG_EDGE.lg) {
    await row("xl", VARIANT_LONG_EDGE.xl, WEBP_QUALITY.xl);
  }
  return rows;
}