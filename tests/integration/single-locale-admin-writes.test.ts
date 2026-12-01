import { BannerPlacement, ProductStatus } from "@prisma/client";
import { afterAll, describe, expect, it } from "vitest";
import { createProduct, duplicateProduct } from "@/server/catalog/products";
import { importValidatedCatalog } from "@/server/catalog/csv/import";
import type { ParsedProductGroup } from "@/server/catalog/csv/validate";
import { prisma } from "@/server/db/prisma";
import {
  syncBannerPrimaryFromBase,
  syncBrandPrimaryFromBase,
  syncCategoryPrimaryFromBase,
  syncFaqPrimaryFromBase,
  syncPagePrimaryFromBase,
  syncSmsTemplatePrimaryFromBase,
  syncStoreSettingsPrimaryFromBase,
} from "@/server/content/sync-primary-locale";
import type { LocaleMode } from "@/lib/i18n/locale-mode";
import { contentPrimaryLocale } from "@/lib/i18n/locale-mode";
import {
  expectNoTranslationLocale,
  expectPrimaryTranslation,
  restoreStoreBothFa,
  setStoreLocaleMode,
} from "./helpers/single-locale-store";

const OTHER: Record<LocaleMode, "en" | "fa"> = {
  FA_ONLY: "en",
  EN_ONLY: "fa",
  BOTH: "fa",
};

async function purgeSingletonSecondaryLocale(mode: LocaleMode): Promise<void> {
  const other = OTHER[mode];
  await prisma.storeSettingsTranslation.deleteMany({
    where: { settingsId: 1, locale: other },
  });
  await prisma.smsTemplateTranslation.deleteMany({ where: { locale: other } });
}

async function exerciseAdminWrites(mode: LocaleMode): Promise<void> {
  await setStoreLocaleMode(mode);
  await purgeSingletonSecondaryLocale(mode);
  const primary = contentPrimaryLocale(mode);
  const other = OTHER[mode];
  const isEn = primary === "en";
  const text = (fa: string, en: string) => (isEn ? en : fa);
  const ts = String(Date.now());

  const category = await prisma.$transaction(async (tx) => {
    const row = await tx.category.create({
      data: {
        name: text("دسته تست", "Test Category"),
        slug: `cat-${mode.toLowerCase()}-${ts}`,
        isActive: true,
      },
    });
    await syncCategoryPrimaryFromBase(tx, mode, {
      id: row.id,
      name: row.name,
      slug: row.slug,
      description: null,
      seoTitle: null,
      seoDescription: null,
    });
    return row;
  });
  await expectPrimaryTranslation(mode, "category", category.id, (r) => {
    expect(r.name).toBe(category.name);
  });
  await expectNoTranslationLocale("category", category.id, other);

  const product = await createProduct({
    name: text("محصول تست", "Test Product"),
    slug: `prod-${mode.toLowerCase()}-${ts}`,
    primaryCategoryId: category.id,
    status: ProductStatus.DRAFT,
    variants: [{ sku: `SKU-${ts}`, price: 120_000, onHand: 2 }],
  });
  expect(product.name.trim().length).toBeGreaterThan(0);
  await expectPrimaryTranslation(mode, "product", product.id, (r) => {
    expect(r.name).toBe(product.name);
  });
  await expectNoTranslationLocale("product", product.id, other);

  const copy = await duplicateProduct(product.id);
  expect(copy).toBeTruthy();
  await expectPrimaryTranslation(mode, "product", copy!.id, (r) => {
    expect(String(r.name)).toContain("(");
  });
  await expectNoTranslationLocale("product", copy!.id, other);

  const csvSlug = `csv-${mode.toLowerCase()}-${ts}`;
  const group: ParsedProductGroup = {
    productSlug: csvSlug,
    productName: text("CSV محصول", "CSV Product"),
    categorySlug: category.slug,
    brandSlug: "",
    productStatus: ProductStatus.DRAFT,
    shortDescription: "",
    description: "",
    nameEn: mode === "BOTH" ? "Ignored in single" : undefined,
    variants: [
      {
        line: 2,
        sku: `CSV-${ts}`,
        price: 90_000,
        salePrice: null,
        saleStartsAt: null,
        saleEndsAt: null,
        onHand: 1,
        options: {},
        images: [],
      },
    ],
  };
  await importValidatedCatalog([group], null);
  const csvProduct = await prisma.product.findFirstOrThrow({ where: { slug: csvSlug } });
  await expectPrimaryTranslation(mode, "product", csvProduct.id, (r) => {
    expect(r.name).toBe(group.productName);
  });
  await expectNoTranslationLocale("product", csvProduct.id, other);

  const brand = await prisma.$transaction(async (tx) => {
    const row = await tx.brand.create({
      data: { name: text("برند", "Brand"), slug: `brand-${ts}`, isActive: true },
    });
    await syncBrandPrimaryFromBase(tx, mode, {
      id: row.id,
      name: row.name,
      slug: row.slug,
    });
    return row;
  });
  await expectNoTranslationLocale("brand", brand.id, other);

  const page = await prisma.$transaction(async (tx) => {
    const row = await tx.page.create({
      data: {
        title: text("صفحه", "Page"),
        body: text("متن", "Body"),
        slug: `page-${ts}`,
        isPublished: true,
      },
    });
    await syncPagePrimaryFromBase(tx, mode, row);
    return row;
  });
  await expectNoTranslationLocale("page", page.id, other);

  const faq = await prisma.$transaction(async (tx) => {
    const row = await tx.faq.create({
      data: {
        question: text("سوال؟", "Question?"),
        answer: text("جواب", "Answer"),
        sortOrder: 0,
        isPublished: true,
      },
    });
    await syncFaqPrimaryFromBase(tx, mode, row);
    return row;
  });
  await expectNoTranslationLocale("faq", faq.id, other);

  const banner = await prisma.$transaction(async (tx) => {
    const row = await tx.banner.create({
      data: {
        title: text("بنر", "Banner"),
        subtitle: null,
        ctaLabel: null,
        imageKey: "test-banner.png",
        link: "/",
        placement: BannerPlacement.HERO,
        sortOrder: 0,
        isActive: true,
      },
    });
    await syncBannerPrimaryFromBase(tx, mode, row);
    return row;
  });
  await expectNoTranslationLocale("banner", banner.id, other);

  await prisma.$transaction(async (tx) => {
    const updated = await tx.storeSettings.update({
      where: { id: 1 },
      data: { storeName: text(`فروشگاه ${ts}`, `Store ${ts}`) },
    });
    await syncStoreSettingsPrimaryFromBase(tx, mode, updated);
  });
  await expectNoTranslationLocale("storeSettings", "1", other);
  const legacy = await prisma.storeSettings.findUniqueOrThrow({ where: { id: 1 } });
  expect(legacy.storeName.length).toBeGreaterThan(0);

  const sms = await prisma.smsTemplate.findUniqueOrThrow({ where: { event: "OTP" } });
  const body = text("متن پیامک", "SMS body");
  await prisma.$transaction(async (tx) => {
    await tx.smsTemplate.update({ where: { id: sms.id }, data: { body } });
    await syncSmsTemplatePrimaryFromBase(tx, mode, sms.id, body);
  });
  await expectNoTranslationLocale("smsTemplate", sms.id, other);

  await prisma.product.deleteMany({
    where: { id: { in: [product.id, copy!.id, csvProduct.id] } },
  });
  await prisma.category.delete({ where: { id: category.id } });
  await prisma.brand.delete({ where: { id: brand.id } });
  await prisma.page.delete({ where: { id: page.id } });
  await prisma.faq.delete({ where: { id: faq.id } });
  await prisma.banner.delete({ where: { id: banner.id } });
}

describe.sequential("single-locale admin writes (primary row + legacy, no other locale)", () => {
  it("FA_ONLY", async () => {
    await exerciseAdminWrites("FA_ONLY");
  });

  it("EN_ONLY", async () => {
    await exerciseAdminWrites("EN_ONLY");
  });

});

afterAll(async () => {
  await restoreStoreBothFa();
});