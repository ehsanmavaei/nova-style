-- AlterTable
ALTER TABLE "Order" ADD COLUMN     "locale" "ShopLocale" NOT NULL DEFAULT 'fa';

-- CreateTable
CREATE TABLE "ProductTranslation" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "productId" UUID NOT NULL,
    "locale" "ShopLocale" NOT NULL,
    "name" TEXT NOT NULL,
    "shortDescription" TEXT,
    "description" TEXT,
    "seoTitle" TEXT,
    "seoDescription" TEXT,
    "normalizedName" TEXT NOT NULL DEFAULT '',
    "slug" TEXT,

    CONSTRAINT "ProductTranslation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ProductImageTranslation" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "imageId" UUID NOT NULL,
    "locale" "ShopLocale" NOT NULL,
    "alt" TEXT NOT NULL DEFAULT '',

    CONSTRAINT "ProductImageTranslation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ProductSpecTranslation" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "specId" UUID NOT NULL,
    "locale" "ShopLocale" NOT NULL,
    "name" TEXT NOT NULL,
    "value" TEXT NOT NULL,

    CONSTRAINT "ProductSpecTranslation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CategoryTranslation" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "categoryId" UUID NOT NULL,
    "locale" "ShopLocale" NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "seoTitle" TEXT,
    "seoDescription" TEXT,
    "slug" TEXT,

    CONSTRAINT "CategoryTranslation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BrandTranslation" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "brandId" UUID NOT NULL,
    "locale" "ShopLocale" NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "seoTitle" TEXT,
    "seoDescription" TEXT,
    "slug" TEXT,

    CONSTRAINT "BrandTranslation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AttributeTranslation" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "attributeId" UUID NOT NULL,
    "locale" "ShopLocale" NOT NULL,
    "name" TEXT NOT NULL,

    CONSTRAINT "AttributeTranslation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AttributeValueTranslation" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "attributeValueId" UUID NOT NULL,
    "locale" "ShopLocale" NOT NULL,
    "value" TEXT NOT NULL,

    CONSTRAINT "AttributeValueTranslation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TagTranslation" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "tagId" UUID NOT NULL,
    "locale" "ShopLocale" NOT NULL,
    "name" TEXT NOT NULL,

    CONSTRAINT "TagTranslation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BannerTranslation" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "bannerId" UUID NOT NULL,
    "locale" "ShopLocale" NOT NULL,
    "title" TEXT NOT NULL,
    "subtitle" TEXT,
    "ctaLabel" TEXT,

    CONSTRAINT "BannerTranslation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MenuItemTranslation" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "menuItemId" UUID NOT NULL,
    "locale" "ShopLocale" NOT NULL,
    "label" TEXT NOT NULL,

    CONSTRAINT "MenuItemTranslation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PageTranslation" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "pageId" UUID NOT NULL,
    "locale" "ShopLocale" NOT NULL,
    "title" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "seoTitle" TEXT,
    "seoDescription" TEXT,
    "slug" TEXT,

    CONSTRAINT "PageTranslation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FaqTranslation" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "faqId" UUID NOT NULL,
    "locale" "ShopLocale" NOT NULL,
    "question" TEXT NOT NULL,
    "answer" TEXT NOT NULL,

    CONSTRAINT "FaqTranslation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DiscountTranslation" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "discountId" UUID NOT NULL,
    "locale" "ShopLocale" NOT NULL,
    "name" TEXT NOT NULL,

    CONSTRAINT "DiscountTranslation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ShippingMethodTranslation" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "methodId" UUID NOT NULL,
    "locale" "ShopLocale" NOT NULL,
    "name" TEXT NOT NULL,

    CONSTRAINT "ShippingMethodTranslation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ShippingZoneTranslation" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "zoneId" UUID NOT NULL,
    "locale" "ShopLocale" NOT NULL,
    "name" TEXT NOT NULL,

    CONSTRAINT "ShippingZoneTranslation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StoreSettingsTranslation" (
    "id" SERIAL NOT NULL,
    "settingsId" INTEGER NOT NULL DEFAULT 1,
    "locale" "ShopLocale" NOT NULL,
    "storeName" TEXT NOT NULL,
    "address" TEXT,
    "defaultSeoTitle" TEXT,
    "defaultSeoDescription" TEXT,
    "maintenanceMessage" TEXT,

    CONSTRAINT "StoreSettingsTranslation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "HomepageSectionTranslation" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "sectionId" UUID NOT NULL,
    "locale" "ShopLocale" NOT NULL,
    "config" JSONB NOT NULL DEFAULT '{}',

    CONSTRAINT "HomepageSectionTranslation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ProvinceTranslation" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "provinceId" UUID NOT NULL,
    "locale" "ShopLocale" NOT NULL,
    "name" TEXT NOT NULL,

    CONSTRAINT "ProvinceTranslation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CityTranslation" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "cityId" UUID NOT NULL,
    "locale" "ShopLocale" NOT NULL,
    "name" TEXT NOT NULL,

    CONSTRAINT "CityTranslation_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ProductTranslation_productId_idx" ON "ProductTranslation"("productId");

-- CreateIndex
CREATE UNIQUE INDEX "ProductTranslation_productId_locale_key" ON "ProductTranslation"("productId", "locale");

-- CreateIndex
CREATE UNIQUE INDEX "ProductTranslation_locale_slug_key" ON "ProductTranslation"("locale", "slug");

-- CreateIndex
CREATE UNIQUE INDEX "ProductImageTranslation_imageId_locale_key" ON "ProductImageTranslation"("imageId", "locale");

-- CreateIndex
CREATE UNIQUE INDEX "ProductSpecTranslation_specId_locale_key" ON "ProductSpecTranslation"("specId", "locale");

-- CreateIndex
CREATE UNIQUE INDEX "CategoryTranslation_categoryId_locale_key" ON "CategoryTranslation"("categoryId", "locale");

-- CreateIndex
CREATE UNIQUE INDEX "CategoryTranslation_locale_slug_key" ON "CategoryTranslation"("locale", "slug");

-- CreateIndex
CREATE UNIQUE INDEX "BrandTranslation_brandId_locale_key" ON "BrandTranslation"("brandId", "locale");

-- CreateIndex
CREATE UNIQUE INDEX "BrandTranslation_locale_slug_key" ON "BrandTranslation"("locale", "slug");

-- CreateIndex
CREATE UNIQUE INDEX "AttributeTranslation_attributeId_locale_key" ON "AttributeTranslation"("attributeId", "locale");

-- CreateIndex
CREATE UNIQUE INDEX "AttributeValueTranslation_attributeValueId_locale_key" ON "AttributeValueTranslation"("attributeValueId", "locale");

-- CreateIndex
CREATE UNIQUE INDEX "TagTranslation_tagId_locale_key" ON "TagTranslation"("tagId", "locale");

-- CreateIndex
CREATE UNIQUE INDEX "BannerTranslation_bannerId_locale_key" ON "BannerTranslation"("bannerId", "locale");

-- CreateIndex
CREATE UNIQUE INDEX "MenuItemTranslation_menuItemId_locale_key" ON "MenuItemTranslation"("menuItemId", "locale");

-- CreateIndex
CREATE UNIQUE INDEX "PageTranslation_pageId_locale_key" ON "PageTranslation"("pageId", "locale");

-- CreateIndex
CREATE UNIQUE INDEX "PageTranslation_locale_slug_key" ON "PageTranslation"("locale", "slug");

-- CreateIndex
CREATE UNIQUE INDEX "FaqTranslation_faqId_locale_key" ON "FaqTranslation"("faqId", "locale");

-- CreateIndex
CREATE UNIQUE INDEX "DiscountTranslation_discountId_locale_key" ON "DiscountTranslation"("discountId", "locale");

-- CreateIndex
CREATE UNIQUE INDEX "ShippingMethodTranslation_methodId_locale_key" ON "ShippingMethodTranslation"("methodId", "locale");

-- CreateIndex
CREATE UNIQUE INDEX "ShippingZoneTranslation_zoneId_locale_key" ON "ShippingZoneTranslation"("zoneId", "locale");

-- CreateIndex
CREATE UNIQUE INDEX "StoreSettingsTranslation_settingsId_locale_key" ON "StoreSettingsTranslation"("settingsId", "locale");

-- CreateIndex
CREATE UNIQUE INDEX "HomepageSectionTranslation_sectionId_locale_key" ON "HomepageSectionTranslation"("sectionId", "locale");

-- CreateIndex
CREATE UNIQUE INDEX "ProvinceTranslation_provinceId_locale_key" ON "ProvinceTranslation"("provinceId", "locale");

-- CreateIndex
CREATE UNIQUE INDEX "CityTranslation_cityId_locale_key" ON "CityTranslation"("cityId", "locale");

-- AddForeignKey
ALTER TABLE "ProductTranslation" ADD CONSTRAINT "ProductTranslation_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProductImageTranslation" ADD CONSTRAINT "ProductImageTranslation_imageId_fkey" FOREIGN KEY ("imageId") REFERENCES "ProductImage"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProductSpecTranslation" ADD CONSTRAINT "ProductSpecTranslation_specId_fkey" FOREIGN KEY ("specId") REFERENCES "ProductSpec"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CategoryTranslation" ADD CONSTRAINT "CategoryTranslation_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "Category"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BrandTranslation" ADD CONSTRAINT "BrandTranslation_brandId_fkey" FOREIGN KEY ("brandId") REFERENCES "Brand"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AttributeTranslation" ADD CONSTRAINT "AttributeTranslation_attributeId_fkey" FOREIGN KEY ("attributeId") REFERENCES "Attribute"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AttributeValueTranslation" ADD CONSTRAINT "AttributeValueTranslation_attributeValueId_fkey" FOREIGN KEY ("attributeValueId") REFERENCES "AttributeValue"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TagTranslation" ADD CONSTRAINT "TagTranslation_tagId_fkey" FOREIGN KEY ("tagId") REFERENCES "Tag"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BannerTranslation" ADD CONSTRAINT "BannerTranslation_bannerId_fkey" FOREIGN KEY ("bannerId") REFERENCES "Banner"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MenuItemTranslation" ADD CONSTRAINT "MenuItemTranslation_menuItemId_fkey" FOREIGN KEY ("menuItemId") REFERENCES "MenuItem"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PageTranslation" ADD CONSTRAINT "PageTranslation_pageId_fkey" FOREIGN KEY ("pageId") REFERENCES "Page"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FaqTranslation" ADD CONSTRAINT "FaqTranslation_faqId_fkey" FOREIGN KEY ("faqId") REFERENCES "Faq"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DiscountTranslation" ADD CONSTRAINT "DiscountTranslation_discountId_fkey" FOREIGN KEY ("discountId") REFERENCES "Discount"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ShippingMethodTranslation" ADD CONSTRAINT "ShippingMethodTranslation_methodId_fkey" FOREIGN KEY ("methodId") REFERENCES "ShippingMethod"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ShippingZoneTranslation" ADD CONSTRAINT "ShippingZoneTranslation_zoneId_fkey" FOREIGN KEY ("zoneId") REFERENCES "ShippingZone"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StoreSettingsTranslation" ADD CONSTRAINT "StoreSettingsTranslation_settingsId_fkey" FOREIGN KEY ("settingsId") REFERENCES "StoreSettings"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HomepageSectionTranslation" ADD CONSTRAINT "HomepageSectionTranslation_sectionId_fkey" FOREIGN KEY ("sectionId") REFERENCES "HomepageSection"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProvinceTranslation" ADD CONSTRAINT "ProvinceTranslation_provinceId_fkey" FOREIGN KEY ("provinceId") REFERENCES "Province"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CityTranslation" ADD CONSTRAINT "CityTranslation_cityId_fkey" FOREIGN KEY ("cityId") REFERENCES "City"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Backfill FA translation rows from legacy text columns (additive; base columns kept for admin Phase 7)
INSERT INTO "ProductTranslation" ("productId", "locale", "name", "shortDescription", "description", "seoTitle", "seoDescription", "normalizedName")
SELECT id, 'fa', name, "shortDescription", description, "seoTitle", "seoDescription", COALESCE("normalizedName", '')
FROM "Product";

INSERT INTO "ProductImageTranslation" ("imageId", "locale", "alt")
SELECT id, 'fa', alt FROM "ProductImage";

INSERT INTO "ProductSpecTranslation" ("specId", "locale", "name", "value")
SELECT id, 'fa', name, value FROM "ProductSpec";

INSERT INTO "CategoryTranslation" ("categoryId", "locale", "name", "description", "seoTitle", "seoDescription")
SELECT id, 'fa', name, description, "seoTitle", "seoDescription" FROM "Category";

INSERT INTO "BrandTranslation" ("brandId", "locale", "name", "description", "seoTitle", "seoDescription")
SELECT id, 'fa', name, description, "seoTitle", "seoDescription" FROM "Brand";

INSERT INTO "AttributeTranslation" ("attributeId", "locale", "name")
SELECT id, 'fa', name FROM "Attribute";

INSERT INTO "AttributeValueTranslation" ("attributeValueId", "locale", "value")
SELECT id, 'fa', value FROM "AttributeValue";

INSERT INTO "TagTranslation" ("tagId", "locale", "name")
SELECT id, 'fa', name FROM "Tag";

INSERT INTO "BannerTranslation" ("bannerId", "locale", "title", "subtitle", "ctaLabel")
SELECT id, 'fa', title, subtitle, "ctaLabel" FROM "Banner";

INSERT INTO "MenuItemTranslation" ("menuItemId", "locale", "label")
SELECT id, 'fa', label FROM "MenuItem";

INSERT INTO "PageTranslation" ("pageId", "locale", "title", "body", "seoTitle", "seoDescription")
SELECT id, 'fa', title, body, "seoTitle", "seoDescription" FROM "Page";

INSERT INTO "FaqTranslation" ("faqId", "locale", "question", "answer")
SELECT id, 'fa', question, answer FROM "Faq";

INSERT INTO "DiscountTranslation" ("discountId", "locale", "name")
SELECT id, 'fa', name FROM "Discount";

INSERT INTO "ShippingMethodTranslation" ("methodId", "locale", "name")
SELECT id, 'fa', name FROM "ShippingMethod";

INSERT INTO "ShippingZoneTranslation" ("zoneId", "locale", "name")
SELECT id, 'fa', name FROM "ShippingZone";

INSERT INTO "StoreSettingsTranslation" ("settingsId", "locale", "storeName", "address", "defaultSeoTitle", "defaultSeoDescription", "maintenanceMessage")
SELECT id, 'fa', "storeName", address, "defaultSeoTitle", "defaultSeoDescription", "maintenanceMessage"
FROM "StoreSettings";

INSERT INTO "HomepageSectionTranslation" ("sectionId", "locale", "config")
SELECT id, 'fa', config FROM "HomepageSection";

INSERT INTO "ProvinceTranslation" ("provinceId", "locale", "name")
SELECT id, 'fa', name FROM "Province";

INSERT INTO "CityTranslation" ("cityId", "locale", "name")
SELECT id, 'fa', name FROM "City";

-- Placeholder EN geo names from slug (starter seeds replace with proper transliterations)
INSERT INTO "ProvinceTranslation" ("provinceId", "locale", "name")
SELECT p.id, 'en', INITCAP(REPLACE(p.slug, '-', ' '))
FROM "Province" p
WHERE NOT EXISTS (
  SELECT 1 FROM "ProvinceTranslation" t WHERE t."provinceId" = p.id AND t.locale = 'en'
);

INSERT INTO "CityTranslation" ("cityId", "locale", "name")
SELECT c.id, 'en', INITCAP(REPLACE(c.slug, '-', ' '))
FROM "City" c
WHERE NOT EXISTS (
  SELECT 1 FROM "CityTranslation" t WHERE t."cityId" = c.id AND t.locale = 'en'
);
