import { existsSync, mkdirSync } from "node:fs";
import path from "node:path";
import sharp from "sharp";

const root = process.cwd();
const outDir = path.join(root, "e2e", "screenshots", "compare");
mkdirSync(outDir, { recursive: true });

async function pair(label, refName, shotName, height) {
  const ref = path.join(root, "reference", refName);
  const shot = path.join(outDir, shotName);
  if (!existsSync(ref) || !existsSync(shot)) {
    console.warn(`Skip ${label}: missing ref or shot`);
    return;
  }
  const refBuf = await sharp(ref).resize({ height, withoutEnlargement: true }).png().toBuffer();
  const refMeta = await sharp(refBuf).metadata();
  const shotBuf = await sharp(shot).resize({ width: refMeta.width, height: refMeta.height, fit: "cover" }).png().toBuffer();
  const labelH = 36;
  const w = refMeta.width ?? height;
  const labelSvg = Buffer.from(
    `<svg width="${w * 2 + 12}" height="${labelH}"><text x="8" y="24" font-family="sans-serif" font-size="16" fill="#111">${label}</text></svg>`,
  );
  const row = await sharp({
    create: {
      width: w * 2 + 12,
      height: (refMeta.height ?? height) + labelH,
      channels: 3,
      background: "#ffffff",
    },
  })
    .composite([
      { input: labelSvg, top: 0, left: 0 },
      { input: refBuf, top: labelH, left: 0 },
      { input: shotBuf, top: labelH, left: w + 12 },
    ])
    .png()
    .toBuffer();
  return row;
}

const desktop = await pair("1440 — reference | built", "1.webp", "home-1440.png", 1800);
const mobile = await pair("375 — reference | built", "6.webp", "home-375.png", 2400);

if (desktop && mobile) {
  const dMeta = await sharp(desktop).metadata();
  const mMeta = await sharp(mobile).metadata();
  const combined = await sharp({
    create: {
      width: Math.max(dMeta.width ?? 0, mMeta.width ?? 0),
      height: (dMeta.height ?? 0) + (mMeta.height ?? 0) + 16,
      channels: 3,
      background: "#f3f4f6",
    },
  })
    .composite([
      { input: desktop, top: 0, left: 0 },
      { input: mobile, top: (dMeta.height ?? 0) + 16, left: 0 },
    ])
    .png()
    .toBuffer();
  const out = path.join(outDir, "home-side-by-side.png");
  await sharp(combined).toFile(out);
  console.log(`Wrote ${out}`);
}
