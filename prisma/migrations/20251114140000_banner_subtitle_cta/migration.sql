ALTER TABLE "Banner" ADD COLUMN "subtitle" TEXT;
ALTER TABLE "Banner" ADD COLUMN "ctaLabel" TEXT;

UPDATE "Banner"
SET
  "subtitle" = COALESCE("subtitle", 'در کالکشن بهار نوا استایل'),
  "ctaLabel" = COALESCE("ctaLabel", 'مشاهده محصولات')
WHERE "placement" = 'HERO';