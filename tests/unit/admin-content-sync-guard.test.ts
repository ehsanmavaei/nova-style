import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const ADMIN_ROOT = path.join(process.cwd(), "src", "app", "api", "admin");
const SERVER_ROOT = path.join(process.cwd(), "src", "server");

type Rule = {
  file: string;
  prismaModel: string;
  syncPrimary: string;
  syncEn: string;
  root?: "admin" | "server";
};

const ENTITY_WRITES: Rule[] = [
  { file: "categories/route.ts", prismaModel: "category", syncPrimary: "syncCategoryPrimaryFromBase", syncEn: "syncCategoryEnTranslation" },
  { file: "categories/[id]/route.ts", prismaModel: "category", syncPrimary: "syncCategoryPrimaryFromBase", syncEn: "syncCategoryEnTranslation" },
  { file: "brands/route.ts", prismaModel: "brand", syncPrimary: "syncBrandPrimaryFromBase", syncEn: "syncBrandEnTranslation" },
  { file: "brands/[id]/route.ts", prismaModel: "brand", syncPrimary: "syncBrandPrimaryFromBase", syncEn: "syncBrandEnTranslation" },
  { file: "banners/route.ts", prismaModel: "banner", syncPrimary: "syncBannerPrimaryFromBase", syncEn: "syncBannerEnTranslation" },
  { file: "banners/[id]/route.ts", prismaModel: "banner", syncPrimary: "syncBannerPrimaryFromBase", syncEn: "syncBannerEnTranslation" },
  { file: "attributes/route.ts", prismaModel: "attribute", syncPrimary: "upsertAttributeFaTranslation", syncEn: "syncAttributeEnTranslation" },
  { file: "attributes/[id]/route.ts", prismaModel: "attribute", syncPrimary: "upsertAttributeFaTranslation", syncEn: "syncAttributeEnTranslation" },
  { file: "menus/[id]/route.ts", prismaModel: "menuItem", syncPrimary: "upsertMenuItemFaTranslation", syncEn: "syncMenuItemEnTranslation" },
  { file: "menus/items/[itemId]/route.ts", prismaModel: "menuItem", syncPrimary: "upsertMenuItemFaTranslation", syncEn: "syncMenuItemEnTranslation" },
  { file: "homepage-sections/route.ts", prismaModel: "homepageSection", syncPrimary: "upsertHomepageSectionFaTranslation", syncEn: "syncHomepageSectionEnTranslation" },
  { file: "homepage-sections/[id]/route.ts", prismaModel: "homepageSection", syncPrimary: "upsertHomepageSectionFaTranslation", syncEn: "syncHomepageSectionEnTranslation" },
  { file: "tags/route.ts", prismaModel: "tag", syncPrimary: "upsertTagFaTranslation", syncEn: "syncTagEnTranslation" },
  { file: "tags/[id]/route.ts", prismaModel: "tag", syncPrimary: "upsertTagFaTranslation", syncEn: "syncTagEnTranslation" },
  { file: "pages/route.ts", prismaModel: "page", syncPrimary: "syncPagePrimaryFromBase", syncEn: "syncPageEnTranslation" },
  { file: "pages/[id]/route.ts", prismaModel: "page", syncPrimary: "syncPagePrimaryFromBase", syncEn: "syncPageEnTranslation" },
  { file: "faqs/route.ts", prismaModel: "faq", syncPrimary: "syncFaqPrimaryFromBase", syncEn: "syncFaqEnTranslation" },
  { file: "faqs/[id]/route.ts", prismaModel: "faq", syncPrimary: "syncFaqPrimaryFromBase", syncEn: "syncFaqEnTranslation" },
  { file: "discounts/route.ts", prismaModel: "discount", syncPrimary: "upsertDiscountFaTranslation", syncEn: "syncDiscountEnTranslation" },
  { file: "discounts/[id]/route.ts", prismaModel: "discount", syncPrimary: "upsertDiscountFaTranslation", syncEn: "syncDiscountEnTranslation" },
  { file: "shipping/methods/[id]/route.ts", prismaModel: "shippingMethod", syncPrimary: "upsertShippingMethodFaTranslation", syncEn: "syncShippingMethodEnTranslation" },
  { file: "shipping/zones/[id]/route.ts", prismaModel: "shippingZone", syncPrimary: "upsertShippingZoneFaTranslation", syncEn: "syncShippingZoneEnTranslation" },
  { file: "settings/store-content/route.ts", prismaModel: "storeSettings", syncPrimary: "syncStoreSettingsPrimaryFromBase", syncEn: "syncStoreSettingsEnTranslation" },
  {
    file: "catalog/products.ts",
    prismaModel: "product",
    syncPrimary: "syncProductPrimaryFromBase",
    syncEn: "syncProductEnTranslation",
    root: "server",
  },
  {
    file: "catalog/product-specs.ts",
    prismaModel: "productSpec",
    syncPrimary: "upsertProductSpecFaTranslation",
    syncEn: "syncProductSpecEnTranslation",
    root: "server",
  },
  {
    file: "catalog/product-images.ts",
    prismaModel: "productImage",
    syncPrimary: "upsertProductImageFaTranslation",
    syncEn: "syncProductImageEnTranslation",
    root: "server",
  },
];

function readRuleFile(rule: Rule): string {
  const base = rule.root === "server" ? SERVER_ROOT : ADMIN_ROOT;
  return fs.readFileSync(path.join(base, rule.file), "utf8");
}

describe("admin content sync guard", () => {
  it("translatable admin writes call primary sync and EN sync helpers", () => {
    const offenders: string[] = [];
    for (const rule of ENTITY_WRITES) {
      const text = readRuleFile(rule);
      const writes = new RegExp(`\\.${rule.prismaModel}\\.(create|update)\\(`).test(text);
      const primaryOk = text.includes(rule.syncPrimary);
      const enOk = text.includes(rule.syncEn);
      if (writes && (!primaryOk || !enOk)) {
        offenders.push(`${rule.root ?? "admin"}:${rule.file}`);
      }
    }
    expect(offenders).toEqual([]);
  });
});