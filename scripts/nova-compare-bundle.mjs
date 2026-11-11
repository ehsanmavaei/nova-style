import { existsSync } from "node:fs";
import path from "node:path";
import sharp from "sharp";

const dir = path.join(process.cwd(), "e2e", "screenshots", "compare");
const files = ["compare-footer.png", "compare-trust.png", "compare-mobile-full.png"].filter((f) =>
  existsSync(path.join(dir, f)),
);
if (!files.length) {
  console.warn("no compare images");
  process.exit(0);
}
let h = 0;
let w = 0;
const rows = [];
for (const f of files) {
  const buf = await sharp(path.join(dir, f)).png().toBuffer();
  const m = await sharp(buf).metadata();
  w = Math.max(w, m.width ?? 0);
  rows.push({ buf, h: m.height ?? 0 });
  h += (m.height ?? 0) + 16;
}
const composites = [];
let top = 0;
for (const row of rows) {
  composites.push({ input: row.buf, top, left: 0 });
  top += row.h + 16;
}
await sharp({
  create: { width: w, height: h, channels: 3, background: "#f3f4f6" },
})
  .composite(composites)
  .png()
  .toFile(path.join(dir, "compare-sections-bundle.png"));
console.log("Wrote compare-sections-bundle.png");
