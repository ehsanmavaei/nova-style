import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { processAndStoreProductImage } from "../src/server/storage/image-pipeline";

export type Crop = { left: number; top: number; width: number; height: number };

function box(x1: number, x2: number, y1: number, y2: number): Crop {
  return { left: x1, top: y1, width: x2 - x1, height: y2 - y1 };
}

export const HERO_CROP = box(190, 850, 355, 802);

const SALE_Y1 = 1160;
const SALE_Y2 = 1430;

export const PRODUCT_CROPS: Record<string, { ref: string; crop: Crop; stripBadge?: boolean }> = {
  "shomiz-sade-kremi": { ref: "2.webp", crop: box(1163, 1418, 551, 841) },
  "pirahan-astin-boland-mardane": { ref: "2.webp", crop: box(845, 1125, 551, 841) },
  "shalvar-mardane-slash": { ref: "2.webp", crop: box(520, 800, 551, 841) },
  "shomiz-nakhi-mahna": { ref: "2.webp", crop: box(205, 474, 551, 841) },
  "crop-kt-jean": { ref: "2.webp", crop: box(1163, 1418, SALE_Y1, SALE_Y2), stripBadge: true },
  "shalvar-jean-blunil": { ref: "2.webp", crop: box(845, 1125, SALE_Y1, SALE_Y2), stripBadge: true },
  "tshirt-arian": { ref: "2.webp", crop: box(520, 800, SALE_Y1, SALE_Y2), stripBadge: true },
  "shomiz-sonia": { ref: "2.webp", crop: box(205, 474, SALE_Y1, SALE_Y2), stripBadge: true },
};

export const GENDER_CUTOUTS: Record<string, Crop> = {
  "lebas-zanane": box(1260, 1375, 1315, 1490),
  "lebas-mardane": box(835, 970, 1330, 1470),
  "lebas-bachegane": box(410, 530, 1345, 1470),
};

/** Safe clothing-only regions on ref 1 (rack) and ref 2 (product rows) — no blog / mockup chrome */
export const EXTRA_CROP_POOL: { ref: string; crop: Crop; stripBadge?: boolean }[] = [
  { ref: "1.webp", crop: box(200, 420, 380, 620) },
  { ref: "1.webp", crop: box(420, 640, 380, 620) },
  { ref: "1.webp", crop: box(640, 860, 380, 620) },
  { ref: "1.webp", crop: box(220, 480, 280, 520) },
  { ref: "1.webp", crop: box(500, 520, 280, 560) },
  { ref: "2.webp", crop: box(205, 474, 551, 841) },
  { ref: "2.webp", crop: box(520, 800, 551, 841) },
  { ref: "2.webp", crop: box(845, 1125, 551, 841) },
  { ref: "2.webp", crop: box(1163, 1418, 551, 841) },
  { ref: "2.webp", crop: box(205, 474, SALE_Y1, SALE_Y2), stripBadge: true },
  { ref: "2.webp", crop: box(520, 800, SALE_Y1, SALE_Y2), stripBadge: true },
  { ref: "2.webp", crop: box(845, 1125, SALE_Y1, SALE_Y2), stripBadge: true },
  { ref: "1.webp", crop: box(1050, 1230, 1280, 1480) },
  { ref: "1.webp", crop: box(620, 800, 1280, 1480) },
  { ref: "1.webp", crop: box(1480, 1660, 1280, 1480) },
  { ref: "1.webp", crop: box(250, 430, 1280, 1480) },
  { ref: "1.webp", crop: box(900, 1100, 1280, 1480) },
  { ref: "1.webp", crop: box(300, 500, 400, 650) },
  { ref: "1.webp", crop: box(700, 900, 400, 650) },
  { ref: "1.webp", crop: box(190, 390, 355, 600) },
  { ref: "1.webp", crop: box(450, 650, 355, 600) },
  { ref: "1.webp", crop: box(650, 850, 355, 802) },
];

async function stripBakedDiscountBadge(buf: Buffer): Promise<Buffer> {
  const meta = await sharp(buf).metadata();
  const w = meta.width ?? 0;
  const h = meta.height ?? 0;
  if (w < 20) return buf;
  const patchW = Math.round(w * 0.22);
  const patchH = Math.round(h * 0.12);
  const sample = await sharp(buf)
    .extract({ left: Math.max(0, w - 24), top: Math.max(0, h - 24), width: 4, height: 4 })
    .toBuffer();
  const fill = await sharp(sample).resize(patchW, patchH).png().toBuffer();
  let out = await sharp(buf).composite([{ input: fill, left: 0, top: 0 }]).png().toBuffer();
  const trimW = Math.round(w * 0.06);
  out = await sharp(out).extract({ left: 0, top: 0, width: w - trimW, height: h }).png().toBuffer();
  return out;
}

async function loadExtract(ref: string, crop: Crop, mirror = false): Promise<Buffer> {
  const fp = path.join(process.cwd(), "reference", ref);
  if (!existsSync(fp)) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="900"><rect fill="#f3f4f6" width="900" height="900"/></svg>`;
    return Buffer.from(svg);
  }
  let pipeline = sharp(await readFile(fp)).extract({
    left: crop.left,
    top: crop.top,
    width: crop.width,
    height: crop.height,
  });
  if (mirror) pipeline = pipeline.flop();
  return pipeline.png().toBuffer();
}

export async function storeReferenceProductImage(
  ref: string,
  crop: Crop,
  mirror = false,
  stripBadge = false,
): Promise<Awaited<ReturnType<typeof processAndStoreProductImage>>> {
  let buf = await loadExtract(ref, crop, mirror);
  if (stripBadge) buf = await stripBakedDiscountBadge(buf);
  buf = await sharp(buf).resize(900, 900, { fit: "cover", position: "centre" }).png().toBuffer();
  return processAndStoreProductImage(buf, "nova-ref");
}

export async function storeHeroBannerImage(): Promise<Awaited<ReturnType<typeof processAndStoreProductImage>>> {
  let buf = await loadExtract("1.webp", HERO_CROP);
  buf = await sharp(buf).resize(1200, 450, { fit: "cover", position: "centre" }).png().toBuffer();
  return processAndStoreProductImage(buf, "nova-hero");
}

export async function storeGenderCutoutImage(crop: Crop): Promise<Awaited<ReturnType<typeof processAndStoreProductImage>>> {
  let buf = await loadExtract("1.webp", crop);
  buf = await sharp(buf).resize(320, 400, { fit: "contain", background: { r: 255, g: 255, b: 255, alpha: 0 } }).png().toBuffer();
  return processAndStoreProductImage(buf, "nova-cutout");
}
