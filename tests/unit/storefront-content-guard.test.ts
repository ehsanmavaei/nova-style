import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const ROOT = path.join(process.cwd(), "src");
const SCAN_DIRS = [
  "server/storefront",
  "server/search",
  "server/cart",
  "server/checkout",
  "server/geo",
  "app/api/geo",
  "app/api/storefront",
  "app/[locale]/(storefront)",
];

function nestedProductNameWithoutTranslations(text: string): boolean {
  const hasLegacyName = /\bproduct:\s*\{[\s\S]{0,1800}?\bname:\s*true/.test(text);
  const hasTranslations =
    /\bproduct:\s*\{[\s\S]{0,1800}?\btranslations:\s*\{/.test(text) ||
    /select:\s*\{[\s\S]{0,1800}?\btranslations:\s*\{[\s\S]{0,400}?\bname:\s*true/.test(text);
  return hasLegacyName && !hasTranslations;
}

function walkTsFiles(dir: string, out: string[] = []): string[] {
  if (!fs.existsSync(dir)) return out;
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) walkTsFiles(full, out);
    else if (ent.name.endsWith(".ts") || ent.name.endsWith(".tsx")) out.push(full);
  }
  return out;
}

describe("storefront content guard", () => {
  it("does not select legacy Product.name in storefront loaders", () => {
    const offenders: string[] = [];
    for (const rel of SCAN_DIRS) {
      const abs = path.join(ROOT, rel);
      for (const file of walkTsFiles(abs)) {
        const relFile = path.relative(ROOT, file).replace(/\\/g, "/");
        const text = fs.readFileSync(file, "utf8");
        if (nestedProductNameWithoutTranslations(text)) {
          offenders.push(relFile);
        }
      }
    }
    expect(offenders).toEqual([]);
  });
});