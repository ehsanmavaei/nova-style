import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const ROOT = path.join(process.cwd(), "src", "app", "api", "admin");

const ENTITY_WRITES: { file: string; prismaModel: string; syncFn: string }[] = [
  { file: "categories/route.ts", prismaModel: "category", syncFn: "upsertCategoryFaTranslation" },
  { file: "categories/[id]/route.ts", prismaModel: "category", syncFn: "upsertCategoryFaTranslation" },
  { file: "brands/route.ts", prismaModel: "brand", syncFn: "upsertBrandFaTranslation" },
  { file: "brands/[id]/route.ts", prismaModel: "brand", syncFn: "upsertBrandFaTranslation" },
  { file: "banners/route.ts", prismaModel: "banner", syncFn: "upsertBannerFaTranslation" },
  { file: "banners/[id]/route.ts", prismaModel: "banner", syncFn: "upsertBannerFaTranslation" },
  { file: "attributes/route.ts", prismaModel: "attribute", syncFn: "upsertAttributeFaTranslation" },
  { file: "attributes/[id]/route.ts", prismaModel: "attribute", syncFn: "upsertAttributeFaTranslation" },
  { file: "menus/[id]/route.ts", prismaModel: "menuItem", syncFn: "upsertMenuItemFaTranslation" },
  { file: "menus/items/[itemId]/route.ts", prismaModel: "menuItem", syncFn: "upsertMenuItemFaTranslation" },
  { file: "homepage-sections/route.ts", prismaModel: "homepageSection", syncFn: "upsertHomepageSectionFaTranslation" },
];

describe("admin content sync guard", () => {
  it("known admin translatable writes call sync-fa upserts", () => {
    const offenders: string[] = [];
    for (const rule of ENTITY_WRITES) {
      const abs = path.join(ROOT, rule.file);
      const text = fs.readFileSync(abs, "utf8");
      const writes = new RegExp(`\\.${rule.prismaModel}\\.(create|update)\\(`).test(text);
      if (writes && !text.includes(rule.syncFn)) {
        offenders.push(rule.file);
      }
    }
    expect(offenders).toEqual([]);
  });
});