-- Idempotent FA backfill from legacy columns (safe to re-run after Phase 6 migration).
-- Mirrors src/server/content/backfill-fa-from-legacy.ts

INSERT INTO "ProductTranslation" ("productId", "locale", "name", "shortDescription", "description", "seoTitle", "seoDescription", "normalizedName")
SELECT id, 'fa', name, "shortDescription", description, "seoTitle", "seoDescription", COALESCE("normalizedName", '')
FROM "Product"
ON CONFLICT ("productId", "locale") DO UPDATE SET
  name = EXCLUDED.name,
  "shortDescription" = EXCLUDED."shortDescription",
  description = EXCLUDED.description,
  "seoTitle" = EXCLUDED."seoTitle",
  "seoDescription" = EXCLUDED."seoDescription",
  "normalizedName" = EXCLUDED."normalizedName";

INSERT INTO "ProductImageTranslation" ("imageId", "locale", "alt")
SELECT id, 'fa', alt FROM "ProductImage"
ON CONFLICT ("imageId", "locale") DO UPDATE SET alt = EXCLUDED.alt;

INSERT INTO "ProductSpecTranslation" ("specId", "locale", "name", "value")
SELECT id, 'fa', name, value FROM "ProductSpec"
ON CONFLICT ("specId", "locale") DO UPDATE SET name = EXCLUDED.name, value = EXCLUDED.value;

INSERT INTO "CategoryTranslation" ("categoryId", "locale", "name", "description", "seoTitle", "seoDescription", "slug")
SELECT id, 'fa', name, description, "seoTitle", "seoDescription", slug FROM "Category"
ON CONFLICT ("categoryId", "locale") DO UPDATE SET
  name = EXCLUDED.name, description = EXCLUDED.description,
  "seoTitle" = EXCLUDED."seoTitle", "seoDescription" = EXCLUDED."seoDescription", slug = EXCLUDED.slug;

INSERT INTO "BrandTranslation" ("brandId", "locale", "name", "description", "seoTitle", "seoDescription", "slug")
SELECT id, 'fa', name, description, "seoTitle", "seoDescription", slug FROM "Brand"
ON CONFLICT ("brandId", "locale") DO UPDATE SET
  name = EXCLUDED.name, description = EXCLUDED.description,
  "seoTitle" = EXCLUDED."seoTitle", "seoDescription" = EXCLUDED."seoDescription", slug = EXCLUDED.slug;

INSERT INTO "AttributeTranslation" ("attributeId", "locale", "name")
SELECT id, 'fa', name FROM "Attribute"
ON CONFLICT ("attributeId", "locale") DO UPDATE SET name = EXCLUDED.name;

INSERT INTO "AttributeValueTranslation" ("attributeValueId", "locale", "value")
SELECT id, 'fa', value FROM "AttributeValue"
ON CONFLICT ("attributeValueId", "locale") DO UPDATE SET value = EXCLUDED.value;

INSERT INTO "TagTranslation" ("tagId", "locale", "name")
SELECT id, 'fa', name FROM "Tag"
ON CONFLICT ("tagId", "locale") DO UPDATE SET name = EXCLUDED.name;

INSERT INTO "BannerTranslation" ("bannerId", "locale", "title", "subtitle", "ctaLabel")
SELECT id, 'fa', title, subtitle, "ctaLabel" FROM "Banner"
ON CONFLICT ("bannerId", "locale") DO UPDATE SET
  title = EXCLUDED.title, subtitle = EXCLUDED.subtitle, "ctaLabel" = EXCLUDED."ctaLabel";

INSERT INTO "MenuItemTranslation" ("menuItemId", "locale", "label")
SELECT id, 'fa', label FROM "MenuItem"
ON CONFLICT ("menuItemId", "locale") DO UPDATE SET label = EXCLUDED.label;

INSERT INTO "PageTranslation" ("pageId", "locale", "title", "body", "seoTitle", "seoDescription", "slug")
SELECT id, 'fa', title, body, "seoTitle", "seoDescription", slug FROM "Page"
ON CONFLICT ("pageId", "locale") DO UPDATE SET
  title = EXCLUDED.title, body = EXCLUDED.body,
  "seoTitle" = EXCLUDED."seoTitle", "seoDescription" = EXCLUDED."seoDescription", slug = EXCLUDED.slug;

INSERT INTO "FaqTranslation" ("faqId", "locale", "question", "answer")
SELECT id, 'fa', question, answer FROM "Faq"
ON CONFLICT ("faqId", "locale") DO UPDATE SET question = EXCLUDED.question, answer = EXCLUDED.answer;

INSERT INTO "DiscountTranslation" ("discountId", "locale", "name")
SELECT id, 'fa', name FROM "Discount"
ON CONFLICT ("discountId", "locale") DO UPDATE SET name = EXCLUDED.name;

INSERT INTO "ShippingMethodTranslation" ("methodId", "locale", "name")
SELECT id, 'fa', name FROM "ShippingMethod"
ON CONFLICT ("methodId", "locale") DO UPDATE SET name = EXCLUDED.name;

INSERT INTO "ShippingZoneTranslation" ("zoneId", "locale", "name")
SELECT id, 'fa', name FROM "ShippingZone"
ON CONFLICT ("zoneId", "locale") DO UPDATE SET name = EXCLUDED.name;

INSERT INTO "StoreSettingsTranslation" ("settingsId", "locale", "storeName", "address", "defaultSeoTitle", "defaultSeoDescription", "maintenanceMessage")
SELECT id, 'fa', "storeName", address, "defaultSeoTitle", "defaultSeoDescription", "maintenanceMessage" FROM "StoreSettings"
ON CONFLICT ("settingsId", "locale") DO UPDATE SET
  "storeName" = EXCLUDED."storeName", address = EXCLUDED.address,
  "defaultSeoTitle" = EXCLUDED."defaultSeoTitle",
  "defaultSeoDescription" = EXCLUDED."defaultSeoDescription",
  "maintenanceMessage" = EXCLUDED."maintenanceMessage";

INSERT INTO "HomepageSectionTranslation" ("sectionId", "locale", "config")
SELECT id, 'fa', config FROM "HomepageSection"
ON CONFLICT ("sectionId", "locale") DO UPDATE SET config = EXCLUDED.config;

INSERT INTO "ProvinceTranslation" ("provinceId", "locale", "name")
SELECT id, 'fa', name FROM "Province"
ON CONFLICT ("provinceId", "locale") DO UPDATE SET name = EXCLUDED.name;

INSERT INTO "CityTranslation" ("cityId", "locale", "name")
SELECT id, 'fa', name FROM "City"
ON CONFLICT ("cityId", "locale") DO UPDATE SET name = EXCLUDED.name;