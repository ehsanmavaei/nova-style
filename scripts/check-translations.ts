import "dotenv/config";
import { LocaleMode as PrismaLocaleMode } from "@prisma/client";
import { contentPrimaryLocale, type LocaleMode } from "../src/lib/i18n/locale-mode";
import { prisma } from "../src/server/db/prisma";

type Pair = { entity: string; missingSql: (primary: string) => string };

const PAIRS: Pair[] = [
  {
    entity: "Product",
    missingSql: (loc) => `SELECT p.id, p.slug FROM "Product" p
      LEFT JOIN "ProductTranslation" t ON t."productId" = p.id AND t.locale = '${loc}'
      WHERE t.id IS NULL`,
  },
  {
    entity: "ProductImage",
    missingSql: (loc) => `SELECT i.id, i."productId" FROM "ProductImage" i
      LEFT JOIN "ProductImageTranslation" t ON t."imageId" = i.id AND t.locale = '${loc}'
      WHERE t.id IS NULL`,
  },
  {
    entity: "ProductSpec",
    missingSql: (loc) => `SELECT s.id, s."productId" FROM "ProductSpec" s
      LEFT JOIN "ProductSpecTranslation" t ON t."specId" = s.id AND t.locale = '${loc}'
      WHERE t.id IS NULL`,
  },
  {
    entity: "Category",
    missingSql: (loc) => `SELECT c.id, c.slug FROM "Category" c
      LEFT JOIN "CategoryTranslation" t ON t."categoryId" = c.id AND t.locale = '${loc}'
      WHERE t.id IS NULL`,
  },
  {
    entity: "Brand",
    missingSql: (loc) => `SELECT b.id, b.slug FROM "Brand" b
      LEFT JOIN "BrandTranslation" t ON t."brandId" = b.id AND t.locale = '${loc}'
      WHERE t.id IS NULL`,
  },
  {
    entity: "Attribute",
    missingSql: (loc) => `SELECT a.id, a.slug FROM "Attribute" a
      LEFT JOIN "AttributeTranslation" t ON t."attributeId" = a.id AND t.locale = '${loc}'
      WHERE t.id IS NULL`,
  },
  {
    entity: "AttributeValue",
    missingSql: (loc) => `SELECT v.id, v.slug FROM "AttributeValue" v
      LEFT JOIN "AttributeValueTranslation" t ON t."attributeValueId" = v.id AND t.locale = '${loc}'
      WHERE t.id IS NULL`,
  },
  {
    entity: "Tag",
    missingSql: (loc) => `SELECT g.id, g.slug FROM "Tag" g
      LEFT JOIN "TagTranslation" t ON t."tagId" = g.id AND t.locale = '${loc}'
      WHERE t.id IS NULL`,
  },
  {
    entity: "Banner",
    missingSql: (loc) => `SELECT b.id FROM "Banner" b
      LEFT JOIN "BannerTranslation" t ON t."bannerId" = b.id AND t.locale = '${loc}'
      WHERE t.id IS NULL`,
  },
  {
    entity: "MenuItem",
    missingSql: (loc) => `SELECT m.id FROM "MenuItem" m
      LEFT JOIN "MenuItemTranslation" t ON t."menuItemId" = m.id AND t.locale = '${loc}'
      WHERE t.id IS NULL`,
  },
  {
    entity: "Page",
    missingSql: (loc) => `SELECT p.id, p.slug FROM "Page" p
      LEFT JOIN "PageTranslation" t ON t."pageId" = p.id AND t.locale = '${loc}'
      WHERE t.id IS NULL`,
  },
  {
    entity: "Faq",
    missingSql: (loc) => `SELECT f.id FROM "Faq" f
      LEFT JOIN "FaqTranslation" t ON t."faqId" = f.id AND t.locale = '${loc}'
      WHERE t.id IS NULL`,
  },
  {
    entity: "Discount",
    missingSql: (loc) => `SELECT d.id, d.code FROM "Discount" d
      LEFT JOIN "DiscountTranslation" t ON t."discountId" = d.id AND t.locale = '${loc}'
      WHERE t.id IS NULL`,
  },
  {
    entity: "ShippingMethod",
    missingSql: (loc) => `SELECT s.id FROM "ShippingMethod" s
      LEFT JOIN "ShippingMethodTranslation" t ON t."methodId" = s.id AND t.locale = '${loc}'
      WHERE t.id IS NULL`,
  },
  {
    entity: "ShippingZone",
    missingSql: (loc) => `SELECT z.id FROM "ShippingZone" z
      LEFT JOIN "ShippingZoneTranslation" t ON t."zoneId" = z.id AND t.locale = '${loc}'
      WHERE t.id IS NULL`,
  },
  {
    entity: "StoreSettings",
    missingSql: (loc) => `SELECT s.id FROM "StoreSettings" s
      LEFT JOIN "StoreSettingsTranslation" t ON t."settingsId" = s.id AND t.locale = '${loc}'
      WHERE t.id IS NULL`,
  },
  {
    entity: "HomepageSection",
    missingSql: (loc) => `SELECT h.id FROM "HomepageSection" h
      LEFT JOIN "HomepageSectionTranslation" t ON t."sectionId" = h.id AND t.locale = '${loc}'
      WHERE t.id IS NULL`,
  },
  {
    entity: "Province",
    missingSql: (loc) => `SELECT p.id FROM "Province" p
      LEFT JOIN "ProvinceTranslation" t ON t."provinceId" = p.id AND t.locale = '${loc}'
      WHERE t.id IS NULL`,
  },
  {
    entity: "City",
    missingSql: (loc) => `SELECT c.id FROM "City" c
      LEFT JOIN "CityTranslation" t ON t."cityId" = c.id AND t.locale = '${loc}'
      WHERE t.id IS NULL`,
  },
  {
    entity: "SmsTemplate",
    missingSql: (loc) => `SELECT s.id, s.event FROM "SmsTemplate" s
      LEFT JOIN "SmsTemplateTranslation" t ON t."templateId" = s.id AND t.locale = '${loc}'
      WHERE t.id IS NULL`,
  },
];

function modeFromDb(value: PrismaLocaleMode | null | undefined): LocaleMode {
  if (value === PrismaLocaleMode.FA_ONLY) return "FA_ONLY";
  if (value === PrismaLocaleMode.EN_ONLY) return "EN_ONLY";
  return "BOTH";
}

async function main() {
  const settings = await prisma.storeSettings.findUnique({
    where: { id: 1 },
    select: { localeMode: true },
  });
  const mode = modeFromDb(settings?.localeMode);
  const primary = contentPrimaryLocale(mode);

  console.log(`Locale mode: ${mode} — checking primary translation locale "${primary}"`);

  let totalMissing = 0;
  for (const pair of PAIRS) {
    const rows = await prisma.$queryRawUnsafe<{ id: string }[]>(pair.missingSql(primary));
    const count = rows.length;
    if (count > 0) {
      console.error(`[missing ${primary.toUpperCase()}] ${pair.entity}: ${count} row(s)`);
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
    console.error(`\nTotal legacy rows without ${primary.toUpperCase()} translation: ${totalMissing}`);
    if (primary === "fa") {
      console.error("Run scripts/backfill-fa-translations.sql or backfill-fa-from-legacy.ts");
    } else {
      console.error("Add EN translation rows via admin sync-en or seed scripts");
    }
    process.exit(1);
  }
  console.log(`\nAll legacy rows have ${primary.toUpperCase()} translation rows.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());