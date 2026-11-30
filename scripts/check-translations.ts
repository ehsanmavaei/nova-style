import "dotenv/config";
import { prisma } from "../src/server/db/prisma";

type Pair = { entity: string; missingSql: string };

const PAIRS: Pair[] = [
  {
    entity: "Product",
    missingSql: `SELECT p.id, p.slug FROM "Product" p
      LEFT JOIN "ProductTranslation" t ON t."productId" = p.id AND t.locale = 'fa'
      WHERE t.id IS NULL`,
  },
  {
    entity: "ProductImage",
    missingSql: `SELECT i.id, i."productId" FROM "ProductImage" i
      LEFT JOIN "ProductImageTranslation" t ON t."imageId" = i.id AND t.locale = 'fa'
      WHERE t.id IS NULL`,
  },
  {
    entity: "ProductSpec",
    missingSql: `SELECT s.id, s."productId" FROM "ProductSpec" s
      LEFT JOIN "ProductSpecTranslation" t ON t."specId" = s.id AND t.locale = 'fa'
      WHERE t.id IS NULL`,
  },
  {
    entity: "Category",
    missingSql: `SELECT c.id, c.slug FROM "Category" c
      LEFT JOIN "CategoryTranslation" t ON t."categoryId" = c.id AND t.locale = 'fa'
      WHERE t.id IS NULL`,
  },
  {
    entity: "Brand",
    missingSql: `SELECT b.id, b.slug FROM "Brand" b
      LEFT JOIN "BrandTranslation" t ON t."brandId" = b.id AND t.locale = 'fa'
      WHERE t.id IS NULL`,
  },
  {
    entity: "Attribute",
    missingSql: `SELECT a.id, a.slug FROM "Attribute" a
      LEFT JOIN "AttributeTranslation" t ON t."attributeId" = a.id AND t.locale = 'fa'
      WHERE t.id IS NULL`,
  },
  {
    entity: "AttributeValue",
    missingSql: `SELECT v.id, v.slug FROM "AttributeValue" v
      LEFT JOIN "AttributeValueTranslation" t ON t."attributeValueId" = v.id AND t.locale = 'fa'
      WHERE t.id IS NULL`,
  },
  {
    entity: "Tag",
    missingSql: `SELECT g.id, g.slug FROM "Tag" g
      LEFT JOIN "TagTranslation" t ON t."tagId" = g.id AND t.locale = 'fa'
      WHERE t.id IS NULL`,
  },
  {
    entity: "Banner",
    missingSql: `SELECT b.id FROM "Banner" b
      LEFT JOIN "BannerTranslation" t ON t."bannerId" = b.id AND t.locale = 'fa'
      WHERE t.id IS NULL`,
  },
  {
    entity: "MenuItem",
    missingSql: `SELECT m.id FROM "MenuItem" m
      LEFT JOIN "MenuItemTranslation" t ON t."menuItemId" = m.id AND t.locale = 'fa'
      WHERE t.id IS NULL`,
  },
  {
    entity: "Page",
    missingSql: `SELECT p.id, p.slug FROM "Page" p
      LEFT JOIN "PageTranslation" t ON t."pageId" = p.id AND t.locale = 'fa'
      WHERE t.id IS NULL`,
  },
  {
    entity: "Faq",
    missingSql: `SELECT f.id FROM "Faq" f
      LEFT JOIN "FaqTranslation" t ON t."faqId" = f.id AND t.locale = 'fa'
      WHERE t.id IS NULL`,
  },
  {
    entity: "Discount",
    missingSql: `SELECT d.id, d.code FROM "Discount" d
      LEFT JOIN "DiscountTranslation" t ON t."discountId" = d.id AND t.locale = 'fa'
      WHERE t.id IS NULL`,
  },
  {
    entity: "ShippingMethod",
    missingSql: `SELECT s.id FROM "ShippingMethod" s
      LEFT JOIN "ShippingMethodTranslation" t ON t."methodId" = s.id AND t.locale = 'fa'
      WHERE t.id IS NULL`,
  },
  {
    entity: "ShippingZone",
    missingSql: `SELECT z.id FROM "ShippingZone" z
      LEFT JOIN "ShippingZoneTranslation" t ON t."zoneId" = z.id AND t.locale = 'fa'
      WHERE t.id IS NULL`,
  },
  {
    entity: "StoreSettings",
    missingSql: `SELECT s.id FROM "StoreSettings" s
      LEFT JOIN "StoreSettingsTranslation" t ON t."settingsId" = s.id AND t.locale = 'fa'
      WHERE t.id IS NULL`,
  },
  {
    entity: "HomepageSection",
    missingSql: `SELECT h.id FROM "HomepageSection" h
      LEFT JOIN "HomepageSectionTranslation" t ON t."sectionId" = h.id AND t.locale = 'fa'
      WHERE t.id IS NULL`,
  },
  {
    entity: "Province",
    missingSql: `SELECT p.id FROM "Province" p
      LEFT JOIN "ProvinceTranslation" t ON t."provinceId" = p.id AND t.locale = 'fa'
      WHERE t.id IS NULL`,
  },
  {
    entity: "City",
    missingSql: `SELECT c.id FROM "City" c
      LEFT JOIN "CityTranslation" t ON t."cityId" = c.id AND t.locale = 'fa'
      WHERE t.id IS NULL`,
  },
  {
    entity: "SmsTemplate",
    missingSql: `SELECT s.id, s.event FROM "SmsTemplate" s
      LEFT JOIN "SmsTemplateTranslation" t ON t."templateId" = s.id AND t.locale = 'fa'
      WHERE t.id IS NULL`,
  },
];

async function main() {
  let totalMissing = 0;
  for (const pair of PAIRS) {
    const rows = await prisma.$queryRawUnsafe<{ id: string }[]>(pair.missingSql);
    const count = rows.length;
    if (count > 0) {
      console.error(`[missing FA] ${pair.entity}: ${count} row(s)`);
      for (const row of rows.slice(0, 5)) {
        console.error(`  - id=${row.id}`);
      }
      if (count > 5) {
        console.error(`  ... and ${count - 5} more`);
      }
      totalMissing += count;
    } else {
      console.log(`[ok] ${pair.entity}`);
    }
  }
  if (totalMissing > 0) {
    console.error(`\nTotal legacy rows without FA translation: ${totalMissing}`);
    console.error("Run scripts/backfill-fa-translations.sql or backfill-fa-from-legacy.ts");
    process.exit(1);
  }
  console.log("\nAll legacy rows have FA translation rows.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());