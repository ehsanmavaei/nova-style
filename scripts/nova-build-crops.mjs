import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import sharp from "sharp";

const root = process.cwd();
const outDir = path.join(root, "reference", "crops-verify");
mkdirSync(outDir, { recursive: true });

function box(x1, x2, y1, y2) {
  return { left: x1, top: y1, width: x2 - x1, height: y2 - y1 };
}

const HERO = box(190, 850, 355, 802);
const NEW_ROW = [
  ["shomiz-sade-kremi", box(1163, 1455, 551, 841)],
  ["pirahan-astin-boland-mardane", box(838, 1130, 551, 841)],
  ["shalvar-mardane-slash", box(513, 805, 551, 841)],
  ["shomiz-nakhi-mahna", box(187, 479, 551, 841)],
];
const SALE_ROW = [
  ["crop-kt-jean", box(1163, 1455, 1140, 1430)],
  ["shalvar-jean-blunil", box(838, 1130, 1140, 1430)],
  ["tshirt-arian", box(513, 805, 1140, 1430)],
  ["shomiz-sonia", box(187, 479, 1140, 1430)],
];
const CUTOUTS = [
  ["lebas-zanane", box(1260, 1375, 1315, 1490)],
  ["lebas-mardane", box(835, 970, 1330, 1470)],
  ["lebas-bachegane", box(410, 530, 1345, 1470)],
];

async function stripBadge(buf) {
  const meta = await sharp(buf).metadata();
  const w = meta.width ?? 0;
  const h = meta.height ?? 0;
  if (w < 20) return buf;
  const patchW = Math.round(w * 0.24);
  const patchH = Math.round(h * 0.14);
  const sample = await sharp(buf).extract({ left: w - 8, top: 8, width: 4, height: 4 }).toBuffer();
  const fill = await sharp(sample).resize(patchW, patchH).png().toBuffer();
  return sharp(buf).composite([{ input: fill, left: 0, top: 0 }]).png().toBuffer();
}

async function cropFile(ref, name, crop, opts = {}) {
  const fp = path.join(root, "reference", ref);
  let buf = await sharp(fp).extract(crop).png().toBuffer();
  if (opts.badge) buf = await stripBadge(buf);
  if (opts.square) buf = await sharp(buf).resize(400, 400, { fit: "cover" }).png().toBuffer();
  writeFileSync(path.join(outDir, `${name}.png`), buf);
}

await cropFile("1.webp", "hero-rack", HERO, { square: false });
for (const [name, crop] of NEW_ROW) await cropFile("2.webp", name, crop, { square: true });
for (const [name, crop] of SALE_ROW) await cropFile("2.webp", `${name}-sale`, crop, { square: true, badge: true });
for (const [name, crop] of CUTOUTS) await cropFile("1.webp", `cutout-${name}`, crop, { square: false });

console.log(`Wrote crops to ${outDir}`);
