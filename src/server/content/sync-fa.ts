import type { Prisma } from "@prisma/client";
import { normalizeProductSearchName } from "@/lib/persian/normalize-text";
import { prisma } from "@/server/db/prisma";

export type Db = Prisma.TransactionClient | typeof prisma;

const FA = "fa" as const;

export async function upsertCategoryFaTranslation(
  db: Db,
  row: {
    id: string;
    name: string;
    description?: string | null;
    seoTitle?: string | null;
    seoDescription?: string | null;
    slug?: string | null;
  },
) {
  await db.categoryTranslation.upsert({
    where: { categoryId_locale: { categoryId: row.id, locale: FA } },
    create: {
      categoryId: row.id,
      locale: FA,
      name: row.name,
      description: row.description ?? null,
      seoTitle: row.seoTitle ?? null,
      seoDescription: row.seoDescription ?? null,
      slug: row.slug ?? null,
    },
    update: {
      name: row.name,
      description: row.description ?? null,
      seoTitle: row.seoTitle ?? null,
      seoDescription: row.seoDescription ?? null,
      slug: row.slug ?? null,
    },
  });
}

export async function upsertBrandFaTranslation(
  db: Db,
  row: {
    id: string;
    name: string;
    description?: string | null;
    seoTitle?: string | null;
    seoDescription?: string | null;
    slug?: string | null;
  },
) {
  await db.brandTranslation.upsert({
    where: { brandId_locale: { brandId: row.id, locale: FA } },
    create: {
      brandId: row.id,
      locale: FA,
      name: row.name,
      description: row.description ?? null,
      seoTitle: row.seoTitle ?? null,
      seoDescription: row.seoDescription ?? null,
      slug: row.slug ?? null,
    },
    update: {
      name: row.name,
      description: row.description ?? null,
      seoTitle: row.seoTitle ?? null,
      seoDescription: row.seoDescription ?? null,
      slug: row.slug ?? null,
    },
  });
}

export async function upsertAttributeFaTranslation(db: Db, row: { id: string; name: string }) {
  await db.attributeTranslation.upsert({
    where: { attributeId_locale: { attributeId: row.id, locale: FA } },
    create: { attributeId: row.id, locale: FA, name: row.name },
    update: { name: row.name },
  });
}

export async function upsertAttributeValueFaTranslation(db: Db, row: { id: string; value: string }) {
  await db.attributeValueTranslation.upsert({
    where: { attributeValueId_locale: { attributeValueId: row.id, locale: FA } },
    create: { attributeValueId: row.id, locale: FA, value: row.value },
    update: { value: row.value },
  });
}

export async function upsertTagFaTranslation(db: Db, row: { id: string; name: string }) {
  await db.tagTranslation.upsert({
    where: { tagId_locale: { tagId: row.id, locale: FA } },
    create: { tagId: row.id, locale: FA, name: row.name },
    update: { name: row.name },
  });
}

export async function upsertBannerFaTranslation(
  db: Db,
  row: { id: string; title: string; subtitle?: string | null; ctaLabel?: string | null },
) {
  await db.bannerTranslation.upsert({
    where: { bannerId_locale: { bannerId: row.id, locale: FA } },
    create: {
      bannerId: row.id,
      locale: FA,
      title: row.title,
      subtitle: row.subtitle ?? null,
      ctaLabel: row.ctaLabel ?? null,
    },
    update: {
      title: row.title,
      subtitle: row.subtitle ?? null,
      ctaLabel: row.ctaLabel ?? null,
    },
  });
}

export async function upsertMenuItemFaTranslation(db: Db, row: { id: string; label: string }) {
  await db.menuItemTranslation.upsert({
    where: { menuItemId_locale: { menuItemId: row.id, locale: FA } },
    create: { menuItemId: row.id, locale: FA, label: row.label },
    update: { label: row.label },
  });
}

export async function upsertPageFaTranslation(
  db: Db,
  row: {
    id: string;
    title: string;
    body: string;
    seoTitle?: string | null;
    seoDescription?: string | null;
    slug?: string | null;
  },
) {
  await db.pageTranslation.upsert({
    where: { pageId_locale: { pageId: row.id, locale: FA } },
    create: {
      pageId: row.id,
      locale: FA,
      title: row.title,
      body: row.body,
      seoTitle: row.seoTitle ?? null,
      seoDescription: row.seoDescription ?? null,
      slug: row.slug ?? null,
    },
    update: {
      title: row.title,
      body: row.body,
      seoTitle: row.seoTitle ?? null,
      seoDescription: row.seoDescription ?? null,
      slug: row.slug ?? null,
    },
  });
}

export async function upsertFaqFaTranslation(
  db: Db,
  row: { id: string; question: string; answer: string },
) {
  await db.faqTranslation.upsert({
    where: { faqId_locale: { faqId: row.id, locale: FA } },
    create: { faqId: row.id, locale: FA, question: row.question, answer: row.answer },
    update: { question: row.question, answer: row.answer },
  });
}

export async function upsertDiscountFaTranslation(db: Db, row: { id: string; name: string }) {
  await db.discountTranslation.upsert({
    where: { discountId_locale: { discountId: row.id, locale: FA } },
    create: { discountId: row.id, locale: FA, name: row.name },
    update: { name: row.name },
  });
}

export async function upsertShippingMethodFaTranslation(db: Db, row: { id: string; name: string }) {
  await db.shippingMethodTranslation.upsert({
    where: { methodId_locale: { methodId: row.id, locale: FA } },
    create: { methodId: row.id, locale: FA, name: row.name },
    update: { name: row.name },
  });
}

export async function upsertShippingZoneFaTranslation(db: Db, row: { id: string; name: string }) {
  await db.shippingZoneTranslation.upsert({
    where: { zoneId_locale: { zoneId: row.id, locale: FA } },
    create: { zoneId: row.id, locale: FA, name: row.name },
    update: { name: row.name },
  });
}

export async function upsertStoreSettingsFaTranslation(
  db: Db,
  row: {
    id: number;
    storeName: string;
    address?: string | null;
    defaultSeoTitle?: string | null;
    defaultSeoDescription?: string | null;
    maintenanceMessage?: string | null;
  },
) {
  await db.storeSettingsTranslation.upsert({
    where: { settingsId_locale: { settingsId: row.id, locale: FA } },
    create: {
      settingsId: row.id,
      locale: FA,
      storeName: row.storeName,
      address: row.address ?? null,
      defaultSeoTitle: row.defaultSeoTitle ?? null,
      defaultSeoDescription: row.defaultSeoDescription ?? null,
      maintenanceMessage: row.maintenanceMessage ?? null,
    },
    update: {
      storeName: row.storeName,
      address: row.address ?? null,
      defaultSeoTitle: row.defaultSeoTitle ?? null,
      defaultSeoDescription: row.defaultSeoDescription ?? null,
      maintenanceMessage: row.maintenanceMessage ?? null,
    },
  });
}

export async function upsertHomepageSectionFaTranslation(
  db: Db,
  row: { id: string; config: Prisma.InputJsonValue },
) {
  await db.homepageSectionTranslation.upsert({
    where: { sectionId_locale: { sectionId: row.id, locale: FA } },
    create: { sectionId: row.id, locale: FA, config: row.config },
    update: { config: row.config },
  });
}

export async function upsertProvinceFaTranslation(db: Db, row: { id: string; name: string }) {
  await db.provinceTranslation.upsert({
    where: { provinceId_locale: { provinceId: row.id, locale: FA } },
    create: { provinceId: row.id, locale: FA, name: row.name },
    update: { name: row.name },
  });
}

export async function upsertCityFaTranslation(db: Db, row: { id: string; name: string }) {
  await db.cityTranslation.upsert({
    where: { cityId_locale: { cityId: row.id, locale: FA } },
    create: { cityId: row.id, locale: FA, name: row.name },
    update: { name: row.name },
  });
}

export async function upsertProductFaTranslationDb(
  db: Db,
  product: {
    id: string;
    slug?: string | null;
    name: string;
    shortDescription: string | null;
    description: string | null;
    seoTitle: string | null;
    seoDescription: string | null;
    normalizedName: string;
  },
) {
  const slug = product.slug?.trim() || null;
  await db.productTranslation.upsert({
    where: { productId_locale: { productId: product.id, locale: FA } },
    create: {
      productId: product.id,
      locale: FA,
      name: product.name,
      shortDescription: product.shortDescription,
      description: product.description,
      seoTitle: product.seoTitle,
      seoDescription: product.seoDescription,
      normalizedName: product.normalizedName || normalizeProductSearchName(product.name),
      slug,
    },
    update: {
      name: product.name,
      shortDescription: product.shortDescription,
      description: product.description,
      seoTitle: product.seoTitle,
      seoDescription: product.seoDescription,
      normalizedName: product.normalizedName || normalizeProductSearchName(product.name),
      slug,
    },
  });
}

export async function upsertProductImageFaTranslation(db: Db, row: { id: string; alt: string }) {
  await db.productImageTranslation.upsert({
    where: { imageId_locale: { imageId: row.id, locale: FA } },
    create: { imageId: row.id, locale: FA, alt: row.alt },
    update: { alt: row.alt },
  });
}

export async function upsertProductSpecFaTranslation(
  db: Db,
  row: { id: string; name: string; value: string },
) {
  await db.productSpecTranslation.upsert({
    where: { specId_locale: { specId: row.id, locale: FA } },
    create: { specId: row.id, locale: FA, name: row.name, value: row.value },
    update: { name: row.name, value: row.value },
  });
}