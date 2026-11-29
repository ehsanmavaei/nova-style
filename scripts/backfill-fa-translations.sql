-- Idempotent FA backfill from legacy columns (safe to re-run after Phase 6 migration).
-- Requires translation tables from migration 20261128073117_content_translations.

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

INSERT INTO "CategoryTranslation" ("categoryId", "locale", "name", "description", "seoTitle", "seoDescription", "slug")
SELECT id, 'fa', name, description, "seoTitle", "seoDescription", slug
FROM "Category"
ON CONFLICT ("categoryId", "locale") DO UPDATE SET
  name = EXCLUDED.name,
  description = EXCLUDED.description,
  "seoTitle" = EXCLUDED."seoTitle",
  "seoDescription" = EXCLUDED."seoDescription",
  slug = EXCLUDED.slug;