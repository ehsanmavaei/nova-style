import { existsSync, readdirSync } from "node:fs";
import path from "node:path";
import sharp from "sharp";

const pagesDir = path.join(process.cwd(), "e2e", "screenshots", "pages");
const outDir = path.join(process.cwd(), "e2e", "screenshots", "compare");
const labels = [
  "listing",
  "product",
  "cart",
  "checkout",
  "login",
  "account",
  "not-found",
  "checkout-success",
  "checkout-failed",
];
const widths = ["375", "1440"];

function shots(w) {
  return labels.map((name) => path.join(pagesDir, `${name}-${w}.png`)).filter((p) => existsSync(p));
}

for (const w of widths) {
  if (!readdirSync(pagesDir, { withFileTypes: true }).length) continue;
}
const rowW = 1440;
const gap = 12;
const labelH = 28;
const shots1440 = shots("1440");
const shots375 = shots("375");
if (!shots1440.length && !shots375.length) {
  console.warn("no page screenshots");
  process.exit(0);
}

async function stack(files, targetW) {
  const thumbs = [];
  let totalH = labelH;
  for (const f of files) {
    const resized = await sharp(f).resize({ width: targetW }).png().toBuffer();
    const m = await sharp(resized).metadata();
    thumbs.push({ buf: resized, h: m.height ?? 0, name: path.basename(f, ".png") });
    totalH += (m.height ?? 0) + labelH + gap;
  }
  let y = 0;
  const composites = [];
  for (const t of thumbs) {
    composites.push({ input: Buffer.from(`<svg width="${targetW}" height="${labelH}"><text x="8" y="20" font-family="sans-serif" font-size="14" fill="#111827">${t.name}</text></svg>`), top: y, left: 0 });
    y += labelH;
    composites.push({ input: t.buf, top: y, left: 0 });
    y += t.h + gap;
  }
  return sharp({
    create: { width: targetW, height: totalH, channels: 3, background: "#f3f4f6" },
  })
    .composite(composites)
    .png()
    .toBuffer();
}

const left = await stack(shots375, Math.min(420, rowW));
const right = await stack(shots1440, rowW);
const lm = await sharp(left).metadata();
const rm = await sharp(right).metadata();
const h = Math.max(lm.height ?? 0, rm.height ?? 0);
const width = (lm.width ?? 0) + (rm.width ?? 0) + gap;

await sharp({
  create: { width, height: h, channels: 3, background: "#e5e7eb" },
})
  .composite([
    { input: left, top: 0, left: 0 },
    { input: right, top: 0, left: (lm.width ?? 0) + gap },
  ])
  .png()
  .toFile(path.join(outDir, "pages-contact-sheet.png"));

console.log("Wrote pages-contact-sheet.png");
