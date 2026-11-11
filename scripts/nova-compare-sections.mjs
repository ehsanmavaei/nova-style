import { existsSync, mkdirSync } from "node:fs";
import path from "node:path";
import sharp from "sharp";

const root = process.cwd();
const compareDir = path.join(root, "e2e", "screenshots", "compare");
mkdirSync(compareDir, { recursive: true });

async function stitch(label, refPath, shotPath, outName, refCrop) {
  if (!existsSync(refPath) || !existsSync(shotPath)) {
    console.warn(`skip ${label}`);
    return;
  }
  let ref = sharp(refPath);
  if (refCrop) ref = ref.extract(refCrop);
  const refBuf = await ref.png().toBuffer();
  const refMeta = await sharp(refBuf).metadata();
  const shotBuf = await sharp(shotPath)
    .resize({ width: refMeta.width, height: refMeta.height, fit: "cover", position: "top" })
    .png()
    .toBuffer();
  const w = refMeta.width ?? 800;
  const h = refMeta.height ?? 400;
  const labelH = 32;
  const out = await sharp({
    create: { width: w * 2 + 12, height: h + labelH, channels: 3, background: "#fff" },
  })
    .composite([
      { input: Buffer.from(`<svg width="${w * 2 + 12}" height="${labelH}"><text x="8" y="22" font-size="15" font-family="Arial" fill="#111">${label}</text></svg>`), top: 0, left: 0 },
      { input: refBuf, top: labelH, left: 0 },
      { input: shotBuf, top: labelH, left: w + 12 },
    ])
    .png()
    .toBuffer();
  await sharp(out).toFile(path.join(compareDir, outName));
  console.log(`Wrote ${outName}`);
}

await stitch(
  "Footer — reference | built",
  path.join(root, "reference", "3.webp"),
  path.join(compareDir, "crop-footer-built.png"),
  "compare-footer.png",
  { left: 0, top: 620, width: 2048, height: 520 },
);
await stitch(
  "Trust — reference | built",
  path.join(root, "reference", "2.webp"),
  path.join(compareDir, "crop-trust-built.png"),
  "compare-trust.png",
  { left: 0, top: 0, width: 2048, height: 520 },
);
await stitch(
  "Mobile full — reference | built",
  path.join(root, "reference", "6.webp"),
  path.join(compareDir, "home-375.png"),
  "compare-mobile-full.png",
  { left: 0, top: 0, width: 2048, height: 1539 },
);
