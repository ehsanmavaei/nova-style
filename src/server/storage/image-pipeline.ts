import { randomUUID } from "node:crypto";
import path from "node:path";
import sharp from "sharp";
import { contentTypeFromKey, putObject } from "@/lib/storage";

export type ProcessedImageKeys = {
  keyThumb: string;
  keyMd: string;
  keyLg: string;
  width: number;
  height: number;
};

const SIZES = {
  thumb: 200,
  md: 600,
  lg: 1200,
} as const;

export async function processAndStoreProductImage(
  buffer: Buffer,
  folder = "products",
): Promise<ProcessedImageKeys> {
  const id = randomUUID();
  const relDir = path.join(folder, id);

  const meta = await sharp(buffer).metadata();
  const width = meta.width ?? 0;
  const height = meta.height ?? 0;

  const keyThumb = path.join(relDir, "thumb.webp").replace(/\\/g, "/");
  const keyMd = path.join(relDir, "md.webp").replace(/\\/g, "/");
  const keyLg = path.join(relDir, "lg.webp").replace(/\\/g, "/");

  async function writeVariant(size: number, key: string): Promise<void> {
    const out = await sharp(buffer)
      .rotate()
      .resize({ width: size, height: size, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 82 })
      .toBuffer();
    await putObject(key, out, contentTypeFromKey(key));
  }

  await writeVariant(SIZES.thumb, keyThumb);
  await writeVariant(SIZES.md, keyMd);
  await writeVariant(SIZES.lg, keyLg);

  return { keyThumb, keyMd, keyLg, width, height };
}
