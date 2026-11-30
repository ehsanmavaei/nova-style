-- CreateTable
CREATE TABLE "SmsTemplateTranslation" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "templateId" UUID NOT NULL,
    "locale" "ShopLocale" NOT NULL,
    "body" TEXT NOT NULL,

    CONSTRAINT "SmsTemplateTranslation_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "SmsTemplateTranslation_templateId_idx" ON "SmsTemplateTranslation"("templateId");

-- CreateIndex
CREATE UNIQUE INDEX "SmsTemplateTranslation_templateId_locale_key" ON "SmsTemplateTranslation"("templateId", "locale");

-- AddForeignKey
ALTER TABLE "SmsTemplateTranslation" ADD CONSTRAINT "SmsTemplateTranslation_templateId_fkey" FOREIGN KEY ("templateId") REFERENCES "SmsTemplate"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Backfill FA from legacy body (idempotent)
INSERT INTO "SmsTemplateTranslation" ("id", "templateId", "locale", "body")
SELECT gen_random_uuid(), t.id, 'fa', t.body
FROM "SmsTemplate" t
WHERE NOT EXISTS (
  SELECT 1 FROM "SmsTemplateTranslation" tr
  WHERE tr."templateId" = t.id AND tr.locale = 'fa'
);