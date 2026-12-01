-- Phase 11: single-language store mode (default BOTH = no behavior change for existing stores).
CREATE TYPE "LocaleMode" AS ENUM ('FA_ONLY', 'EN_ONLY', 'BOTH');

ALTER TABLE "StoreSettings" ADD COLUMN "localeMode" "LocaleMode" NOT NULL DEFAULT 'BOTH';