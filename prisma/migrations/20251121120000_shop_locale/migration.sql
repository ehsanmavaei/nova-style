-- CreateEnum
CREATE TYPE "ShopLocale" AS ENUM ('fa', 'en');

-- AlterTable
ALTER TABLE "Customer" ADD COLUMN "preferredLocale" "ShopLocale";

-- AlterTable
ALTER TABLE "StoreSettings" ADD COLUMN "defaultLocale" "ShopLocale" NOT NULL DEFAULT 'fa';