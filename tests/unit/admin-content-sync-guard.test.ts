import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const ADMIN_ROOT = path.join(process.cwd(), "src", "app", "api", "admin");
const SERVER_ROOT = path.join(process.cwd(), "src", "server");

type Rule = {
  file: string;
  prismaModel: string;
  syncFa: string;
  syncEn: string;
  root?: "admin" | "server";
};

const ENTITY_WRITES: Rule[] = [
  { file: "categories/route.ts", prismaModel: "category", syncFa: "upsertCategoryFaTranslation", syncEn: "syncCategoryEnTranslation" },
  { file: "categories/[id]/route.ts", prismaModel: "category", syncFa: "upsertCategoryFaTranslation", syncEn: "syncCategoryEnTranslation" },
  { file: "brands/route.ts", prismaModel: "brand", syncFa: "upsertBrandFaTranslation", syncEn: "syncBrandEnTranslation" },
  { file: "brands/[id]/route.ts", prismaModel: "brand", syncFa: "upsertBrandFaTranslation", syncEn: "syncBrandEnTranslation" },
  { file: "banners/route.ts", prismaModel: "banner", syncFa: "upsertBannerFaTranslation", syncEn: "syncBannerEnTranslation" },
  { file: "banners/[id]/route.ts", prismaModel: "banner", syncFa: "upsertBannerFaTranslation", syncEn: "syncBannerEnTranslation" },
  { file: "attributes/route.ts", prismaModel: "attribute", syncFa: "upsertAttributeFaTranslation", syncEn: "syncAttributeEnTranslation" },
  { file: "attributes/[id]/route.ts", prismaModel: "attribute", syncFa: "upsertAttributeFaTranslation", syncEn: "syncAttributeEnTranslation" },
  { file: "menus/[id]/route.ts", prismaModel: "menuItem", syncFa: "upsertMenuItemFaTranslation", syncEn: "syncMenuItemEnTranslation" },
  { file: "menus/items/[itemId]/route.ts", prismaModel: "menuItem", syncFa: "upsertMenuItemFaTranslation", syncEn: "syncMenuItemEnTranslation" },
  { file: "homepage-sections/route.ts", prismaModel: "homepageSection", syncFa: "upsertHomepageSectionFaTranslation", syncEn: "syncHomepageSectionEnTranslation" },
  { file: "homepage-sections/[id]/route.ts", prismaModel: "homepageSection", syncFa: "upsertHomepageSectionFaTranslation", syncEn: "syncHomepageSectionEnTranslation" },
  { file: "tags/route.ts", prismaModel: "tag", syncFa: "upsertTagFaTranslation", syncEn: "syncTagEnTranslation" },
  { file: "tags/[id]/route.ts", prismaModel: "tag", syncFa: "upsertTagFaTranslation", syncEn: "syncTagEnTranslation" },
  { file: "pages/route.ts", prismaModel: "page", syncFa: "upsertPageFaTranslation", syncEn: "syncPageEnTranslation" },
  { file: "pages/[id]/route.ts", prismaModel: "page", syncFa: "upsertPageFaTranslation", syncEn: "syncPageEnTranslation" },
  { file: "faqs/route.ts", prismaModel: "faq", syncFa: "upsertFaqFaTranslation", syncEn: "syncFaqEnTranslation" },
  { file: "faqs/[id]/route.ts", prismaModel: "faq", syncFa: "upsertFaqFaTranslation", syncEn: "syncFaqEnTranslation" },
  { file: "discounts/route.ts", prismaModel: "discount", syncFa: "upsertDiscountFaTranslation", syncEn: "syncDiscountEnTranslation" },
  { file: "discounts/[id]/route.ts", prismaModel: "discount", syncFa: "upsertDiscountFaTranslation", syncEn: "syncDiscountEnTranslation" },
  { file: "shipping/methods/[id]/route.ts", prismaModel: "shippingMethod", syncFa: "upsertShippingMethodFaTranslation", syncEn: "syncShippingMethodEnTranslation" },
  { file: "shipping/zones/[id]/route.ts", prismaModel: "shippingZone", syncFa: "upsertShippingZoneFaTranslation", syncEn: "syncShippingZoneEnTranslation" },
  { file: "settings/store-content/route.ts", prismaModel: "storeSettings", syncFa: "upsertStoreSettingsFaTranslation", syncEn: "syncStoreSettingsEnTranslation" },
  {
    file: "catalog/products.ts",
    prismaModel: "product",
    syncFa: "upsertProductFaTranslationDb",
    syncEn: "syncProductEnTranslation",
    root: "server",
  },
  {
    file: "catalog/product-specs.ts",
    prismaModel: "productSpec",
    syncFa: "upsertProductSpecFaTranslation",
    syncEn: "syncProductSpecEnTranslation",
    root: "server",
  },
  {
    file: "catalog/product-images.ts",
    prismaModel: "productImage",
    syncFa: "upsertProductImageFaTranslation",
    syncEn: "syncProductImageEnTranslation",
    root: "server",
  },
];

function readRuleFile(rule: Rule): string {
  const base = rule.root === "server" ? SERVER_ROOT : ADMIN_ROOT;
  return fs.readFileSync(path.join(base, rule.file), "utf8");
}

describe("admin content sync guard", () => {
  it("translatable admin writes call FA upsert and EN sync helpers", () => {
    const offenders: string[] = [];
    for (const rule of ENTITY_WRITES) {
      const text = readRuleFile(rule);
      const writes = new RegExp(`\\.${rule.prismaModel}\\.(create|update)\\(`).test(text);
      const faOk = text.includes(rule.syncFa);
      const enOk = text.includes(rule.syncEn);
      if (writes && (!faOk || !enOk)) {
        offenders.push(`${rule.root ?? "admin"}:${rule.file}`);
      }
    }
    expect(offenders).toEqual([]);
  });
});