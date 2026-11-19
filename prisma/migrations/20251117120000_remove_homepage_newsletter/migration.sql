DELETE FROM "HomepageSection" WHERE type = 'NEWSLETTER';

CREATE TYPE "HomepageSectionType_new" AS ENUM (
  'BANNER',
  'CATEGORIES',
  'FEATURED',
  'BESTSELLERS',
  'DISCOUNTED',
  'NEW_ARRIVALS',
  'BRANDS',
  'TRUST',
  'SOCIAL'
);

ALTER TABLE "HomepageSection"
  ALTER COLUMN "type" TYPE "HomepageSectionType_new"
  USING ("type"::text::"HomepageSectionType_new");

DROP TYPE "HomepageSectionType";

ALTER TYPE "HomepageSectionType_new" RENAME TO "HomepageSectionType";