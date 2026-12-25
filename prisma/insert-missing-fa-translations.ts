import type { PrismaClient } from "@prisma/client";

/**
 * Insert missing FA translation rows from legacy columns.
 * Never updates an existing translation, so admin-edited FA text is preserved.
 */
export async function insertMissingFaTranslations(prisma: PrismaClient): Promise<void> {
  await prisma.$executeRaw`
    INSERT INTO "ProductTranslation" ("productId", "locale", "name", "shortDescription", "description", "seoTitle", "seoDescription", "normalizedName")
    SELECT p.id, 'fa', p.name, p."shortDescription", p.description, p."seoTitle", p."seoDescription", COALESCE(p."normalizedName", '')
    FROM "Product" p
    WHERE NOT EXISTS (
      SELECT 1 FROM "ProductTranslation" t WHERE t."productId" = p.id AND t.locale = 'fa'
    )`;

  await prisma.$executeRaw`
    INSERT INTO "ProductImageTranslation" ("imageId", "locale", "alt")
    SELECT i.id, 'fa', i.alt
    FROM "ProductImage" i
    WHERE NOT EXISTS (
      SELECT 1 FROM "ProductImageTranslation" t WHERE t."imageId" = i.id AND t.locale = 'fa'
    )`;

  await prisma.$executeRaw`
    INSERT INTO "ProductSpecTranslation" ("specId", "locale", "name", "value")
    SELECT s.id, 'fa', s.name, s.value
    FROM "ProductSpec" s
    WHERE NOT EXISTS (
      SELECT 1 FROM "ProductSpecTranslation" t WHERE t."specId" = s.id AND t.locale = 'fa'
    )`;

  await prisma.$executeRaw`
    INSERT INTO "CategoryTranslation" ("categoryId", "locale", "name", "description", "seoTitle", "seoDescription", "slug")
    SELECT c.id, 'fa', c.name, c.description, c."seoTitle", c."seoDescription", c.slug
    FROM "Category" c
    WHERE NOT EXISTS (
      SELECT 1 FROM "CategoryTranslation" t WHERE t."categoryId" = c.id AND t.locale = 'fa'
    )`;

  await prisma.$executeRaw`
    INSERT INTO "BrandTranslation" ("brandId", "locale", "name", "description", "seoTitle", "seoDescription", "slug")
    SELECT b.id, 'fa', b.name, b.description, b."seoTitle", b."seoDescription", b.slug
    FROM "Brand" b
    WHERE NOT EXISTS (
      SELECT 1 FROM "BrandTranslation" t WHERE t."brandId" = b.id AND t.locale = 'fa'
    )`;

  await prisma.$executeRaw`
    INSERT INTO "AttributeTranslation" ("attributeId", "locale", "name")
    SELECT a.id, 'fa', a.name
    FROM "Attribute" a
    WHERE NOT EXISTS (
      SELECT 1 FROM "AttributeTranslation" t WHERE t."attributeId" = a.id AND t.locale = 'fa'
    )`;

  await prisma.$executeRaw`
    INSERT INTO "AttributeValueTranslation" ("attributeValueId", "locale", "value")
    SELECT v.id, 'fa', v.value
    FROM "AttributeValue" v
    WHERE NOT EXISTS (
      SELECT 1 FROM "AttributeValueTranslation" t WHERE t."attributeValueId" = v.id AND t.locale = 'fa'
    )`;

  await prisma.$executeRaw`
    INSERT INTO "TagTranslation" ("tagId", "locale", "name")
    SELECT g.id, 'fa', g.name
    FROM "Tag" g
    WHERE NOT EXISTS (
      SELECT 1 FROM "TagTranslation" t WHERE t."tagId" = g.id AND t.locale = 'fa'
    )`;

  await prisma.$executeRaw`
    INSERT INTO "BannerTranslation" ("bannerId", "locale", "title", "subtitle", "ctaLabel")
    SELECT b.id, 'fa', b.title, b.subtitle, b."ctaLabel"
    FROM "Banner" b
    WHERE NOT EXISTS (
      SELECT 1 FROM "BannerTranslation" t WHERE t."bannerId" = b.id AND t.locale = 'fa'
    )`;

  await prisma.$executeRaw`
    INSERT INTO "MenuItemTranslation" ("menuItemId", "locale", "label")
    SELECT m.id, 'fa', m.label
    FROM "MenuItem" m
    WHERE NOT EXISTS (
      SELECT 1 FROM "MenuItemTranslation" t WHERE t."menuItemId" = m.id AND t.locale = 'fa'
    )`;

  await prisma.$executeRaw`
    INSERT INTO "PageTranslation" ("pageId", "locale", "title", "body", "seoTitle", "seoDescription", "slug")
    SELECT p.id, 'fa', p.title, p.body, p."seoTitle", p."seoDescription", p.slug
    FROM "Page" p
    WHERE NOT EXISTS (
      SELECT 1 FROM "PageTranslation" t WHERE t."pageId" = p.id AND t.locale = 'fa'
    )`;

  await prisma.$executeRaw`
    INSERT INTO "FaqTranslation" ("faqId", "locale", "question", "answer")
    SELECT f.id, 'fa', f.question, f.answer
    FROM "Faq" f
    WHERE NOT EXISTS (
      SELECT 1 FROM "FaqTranslation" t WHERE t."faqId" = f.id AND t.locale = 'fa'
    )`;

  await prisma.$executeRaw`
    INSERT INTO "DiscountTranslation" ("discountId", "locale", "name")
    SELECT d.id, 'fa', d.name
    FROM "Discount" d
    WHERE NOT EXISTS (
      SELECT 1 FROM "DiscountTranslation" t WHERE t."discountId" = d.id AND t.locale = 'fa'
    )`;

  await prisma.$executeRaw`
    INSERT INTO "ShippingMethodTranslation" ("methodId", "locale", "name")
    SELECT s.id, 'fa', s.name
    FROM "ShippingMethod" s
    WHERE NOT EXISTS (
      SELECT 1 FROM "ShippingMethodTranslation" t WHERE t."methodId" = s.id AND t.locale = 'fa'
    )`;

  await prisma.$executeRaw`
    INSERT INTO "ShippingZoneTranslation" ("zoneId", "locale", "name")
    SELECT z.id, 'fa', z.name
    FROM "ShippingZone" z
    WHERE NOT EXISTS (
      SELECT 1 FROM "ShippingZoneTranslation" t WHERE t."zoneId" = z.id AND t.locale = 'fa'
    )`;

  await prisma.$executeRaw`
    INSERT INTO "StoreSettingsTranslation" ("settingsId", "locale", "storeName", "address", "defaultSeoTitle", "defaultSeoDescription", "maintenanceMessage")
    SELECT s.id, 'fa', s."storeName", s.address, s."defaultSeoTitle", s."defaultSeoDescription", s."maintenanceMessage"
    FROM "StoreSettings" s
    WHERE NOT EXISTS (
      SELECT 1 FROM "StoreSettingsTranslation" t WHERE t."settingsId" = s.id AND t.locale = 'fa'
    )`;

  await prisma.$executeRaw`
    INSERT INTO "HomepageSectionTranslation" ("sectionId", "locale", "config")
    SELECT h.id, 'fa', h.config
    FROM "HomepageSection" h
    WHERE NOT EXISTS (
      SELECT 1 FROM "HomepageSectionTranslation" t WHERE t."sectionId" = h.id AND t.locale = 'fa'
    )`;

  await prisma.$executeRaw`
    INSERT INTO "ProvinceTranslation" ("provinceId", "locale", "name")
    SELECT p.id, 'fa', p.name
    FROM "Province" p
    WHERE NOT EXISTS (
      SELECT 1 FROM "ProvinceTranslation" t WHERE t."provinceId" = p.id AND t.locale = 'fa'
    )`;

  await prisma.$executeRaw`
    INSERT INTO "CityTranslation" ("cityId", "locale", "name")
    SELECT c.id, 'fa', c.name
    FROM "City" c
    WHERE NOT EXISTS (
      SELECT 1 FROM "CityTranslation" t WHERE t."cityId" = c.id AND t.locale = 'fa'
    )`;

  await prisma.$executeRaw`
    INSERT INTO "SmsTemplateTranslation" ("templateId", "locale", "body")
    SELECT s.id, 'fa', s.body
    FROM "SmsTemplate" s
    WHERE NOT EXISTS (
      SELECT 1 FROM "SmsTemplateTranslation" t WHERE t."templateId" = s.id AND t.locale = 'fa'
    )`;
}
