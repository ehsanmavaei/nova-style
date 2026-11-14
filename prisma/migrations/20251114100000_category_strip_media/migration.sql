-- AlterTable
ALTER TABLE "Category" ADD COLUMN "iconName" TEXT,
ADD COLUMN "showInHomeStripWhenEmpty" BOOLEAN NOT NULL DEFAULT false;