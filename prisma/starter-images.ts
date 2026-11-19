import sharp from "sharp";
import { processAndStoreProductImage } from "../src/server/storage/image-pipeline";

export async function starterGradientBuffer(h1: number, h2?: number): Promise<Buffer> {
  const hB = h2 ?? (h1 + 35) % 360;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="720" height="900">
    <defs>
      <linearGradient id="g" x1="0" y1="0" x2="0.85" y2="1">
        <stop offset="0%" stop-color="hsl(${h1}, 42%, 72%)"/>
        <stop offset="100%" stop-color="hsl(${hB}, 38%, 42%)"/>
      </linearGradient>
    </defs>
    <rect width="720" height="900" fill="url(#g)"/>
  </svg>`;
  return sharp(Buffer.from(svg)).png().toBuffer();
}

export async function storeStarterImage(stableRelDir: string, h1: number, h2?: number) {
  const buffer = await starterGradientBuffer(h1, h2);
  return processAndStoreProductImage(buffer, "starter", stableRelDir.replace(/^\/+/, ""));
}