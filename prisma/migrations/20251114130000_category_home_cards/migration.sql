-- AlterTable
ALTER TABLE "Category" ADD COLUMN "showInHomeCards" BOOLEAN NOT NULL DEFAULT false;

UPDATE "Category"
SET "showInHomeCards" = true
WHERE "deletedAt" IS NULL
  AND "slug" IN ('lebas-zanane', 'lebas-mardane', 'lebas-bachegane');

UPDATE "Category"
SET "name" = 'تی‌شرت'
WHERE "slug" = 'tshirt' AND "name" IN ('تی‌شرF', 'تی‌شرت');