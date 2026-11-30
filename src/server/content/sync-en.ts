import type { Prisma } from "@prisma/client";
import { normalizeEnglishSearchName } from "@/lib/persian/normalize-text";
import { trimLocalizedValue, hasAnyLocalizedValue } from "@/lib/admin/localized-content";
import type { Db } from "./sync-fa";

const EN = "en" as const;

function norm(v: string | null | undefined): string | null {
  return trimLocalizedValue(v ?? null);
}

export type ProductEnInput = {
  name?: string | null;
  shortDescription?: string | null;
  description?: string | null;
  seoTitle?: string | null;
  seoDescription?: string | null;
  slug?: string | null;
};

export async function syncProductEnTranslation(
  db: Db,
  productId: string,
  en: ProductEnInput | null | undefined,
) {
  const data = {
    name: norm(en?.name) ?? "",
    shortDescription: norm(en?.shortDescription),
    description: norm(en?.description),
    seoTitle: norm(en?.seoTitle),
    seoDescription: norm(en?.seoDescription),
    slug: norm(en?.slug),
  };
  const keys = ["name", "shortDescription", "description", "seoTitle", "seoDescription", "slug"] as const;
  if (!hasAnyLocalizedValue(data, keys)) {
    await db.productTranslation.deleteMany({ where: { productId, locale: EN } });
    return;
  }
  await db.productTranslation.upsert({
    where: { productId_locale: { productId, locale: EN } },
    create: {
      productId,
      locale: EN,
      name: data.name,
      shortDescription: data.shortDescription,
      description: data.description,
      seoTitle: data.seoTitle,
      seoDescription: data.seoDescription,
      slug: data.slug,
      normalizedName: data.name ? normalizeEnglishSearchName(data.name) : "",
    },
    update: {
      name: data.name,
      shortDescription: data.shortDescription,
      description: data.description,
      seoTitle: data.seoTitle,
      seoDescription: data.seoDescription,
      slug: data.slug,
      normalizedName: data.name ? normalizeEnglishSearchName(data.name) : "",
    },
  });
}

export type CategoryEnInput = ProductEnInput;

export async function syncCategoryEnTranslation(
  db: Db,
  categoryId: string,
  en: Omit<ProductEnInput, never> | null | undefined,
) {
  const data = {
    name: norm(en?.name) ?? "",
    description: norm(en?.description),
    seoTitle: norm(en?.seoTitle),
    seoDescription: norm(en?.seoDescription),
    slug: norm(en?.slug),
  };
  const keys = ["name", "description", "seoTitle", "seoDescription", "slug"] as const;
  if (!hasAnyLocalizedValue(data, keys)) {
    await db.categoryTranslation.deleteMany({ where: { categoryId, locale: EN } });
    return;
  }
  await db.categoryTranslation.upsert({
    where: { categoryId_locale: { categoryId, locale: EN } },
    create: {
      categoryId,
      locale: EN,
      name: data.name,
      description: data.description,
      seoTitle: data.seoTitle,
      seoDescription: data.seoDescription,
      slug: data.slug,
    },
    update: {
      name: data.name,
      description: data.description,
      seoTitle: data.seoTitle,
      seoDescription: data.seoDescription,
      slug: data.slug,
    },
  });
}

export async function syncBrandEnTranslation(
  db: Db,
  brandId: string,
  en: CategoryEnInput | null | undefined,
) {
  const data = {
    name: norm(en?.name) ?? "",
    description: norm(en?.description),
    seoTitle: norm(en?.seoTitle),
    seoDescription: norm(en?.seoDescription),
    slug: norm(en?.slug),
  };
  const keys = ["name", "description", "seoTitle", "seoDescription", "slug"] as const;
  if (!hasAnyLocalizedValue(data, keys)) {
    await db.brandTranslation.deleteMany({ where: { brandId, locale: EN } });
    return;
  }
  await db.brandTranslation.upsert({
    where: { brandId_locale: { brandId, locale: EN } },
    create: {
      brandId,
      locale: EN,
      name: data.name,
      description: data.description,
      seoTitle: data.seoTitle,
      seoDescription: data.seoDescription,
      slug: data.slug,
    },
    update: {
      name: data.name,
      description: data.description,
      seoTitle: data.seoTitle,
      seoDescription: data.seoDescription,
      slug: data.slug,
    },
  });
}

export async function syncAttributeEnTranslation(
  db: Db,
  attributeId: string,
  en: { name?: string | null } | null | undefined,
) {
  const name = norm(en?.name);
  if (!name) {
    await db.attributeTranslation.deleteMany({ where: { attributeId, locale: EN } });
    return;
  }
  await db.attributeTranslation.upsert({
    where: { attributeId_locale: { attributeId, locale: EN } },
    create: { attributeId, locale: EN, name },
    update: { name },
  });
}

export async function syncAttributeValueEnTranslation(
  db: Db,
  attributeValueId: string,
  en: { value?: string | null } | null | undefined,
) {
  const value = norm(en?.value);
  if (!value) {
    await db.attributeValueTranslation.deleteMany({ where: { attributeValueId, locale: EN } });
    return;
  }
  await db.attributeValueTranslation.upsert({
    where: { attributeValueId_locale: { attributeValueId, locale: EN } },
    create: { attributeValueId, locale: EN, value },
    update: { value },
  });
}

export async function syncTagEnTranslation(
  db: Db,
  tagId: string,
  en: { name?: string | null } | null | undefined,
) {
  const name = norm(en?.name);
  if (!name) {
    await db.tagTranslation.deleteMany({ where: { tagId, locale: EN } });
    return;
  }
  await db.tagTranslation.upsert({
    where: { tagId_locale: { tagId, locale: EN } },
    create: { tagId, locale: EN, name },
    update: { name },
  });
}

export async function syncBannerEnTranslation(
  db: Db,
  bannerId: string,
  en: { title?: string | null; subtitle?: string | null; ctaLabel?: string | null } | null | undefined,
) {
  const data = {
    title: norm(en?.title) ?? "",
    subtitle: norm(en?.subtitle),
    ctaLabel: norm(en?.ctaLabel),
  };
  const keys = ["title", "subtitle", "ctaLabel"] as const;
  if (!hasAnyLocalizedValue(data, keys)) {
    await db.bannerTranslation.deleteMany({ where: { bannerId, locale: EN } });
    return;
  }
  await db.bannerTranslation.upsert({
    where: { bannerId_locale: { bannerId, locale: EN } },
    create: {
      bannerId,
      locale: EN,
      title: data.title,
      subtitle: data.subtitle,
      ctaLabel: data.ctaLabel,
    },
    update: {
      title: data.title,
      subtitle: data.subtitle,
      ctaLabel: data.ctaLabel,
    },
  });
}

export async function syncMenuItemEnTranslation(
  db: Db,
  menuItemId: string,
  en: { label?: string | null } | null | undefined,
) {
  const label = norm(en?.label);
  if (!label) {
    await db.menuItemTranslation.deleteMany({ where: { menuItemId, locale: EN } });
    return;
  }
  await db.menuItemTranslation.upsert({
    where: { menuItemId_locale: { menuItemId, locale: EN } },
    create: { menuItemId, locale: EN, label },
    update: { label },
  });
}

export async function syncPageEnTranslation(
  db: Db,
  pageId: string,
  en: {
    title?: string | null;
    body?: string | null;
    seoTitle?: string | null;
    seoDescription?: string | null;
    slug?: string | null;
  } | null | undefined,
) {
  const data = {
    title: norm(en?.title) ?? "",
    body: norm(en?.body) ?? "",
    seoTitle: norm(en?.seoTitle),
    seoDescription: norm(en?.seoDescription),
    slug: norm(en?.slug),
  };
  const keys = ["title", "body", "seoTitle", "seoDescription", "slug"] as const;
  if (!hasAnyLocalizedValue(data, keys)) {
    await db.pageTranslation.deleteMany({ where: { pageId, locale: EN } });
    return;
  }
  await db.pageTranslation.upsert({
    where: { pageId_locale: { pageId, locale: EN } },
    create: {
      pageId,
      locale: EN,
      title: data.title,
      body: data.body,
      seoTitle: data.seoTitle,
      seoDescription: data.seoDescription,
      slug: data.slug,
    },
    update: {
      title: data.title,
      body: data.body,
      seoTitle: data.seoTitle,
      seoDescription: data.seoDescription,
      slug: data.slug,
    },
  });
}

export async function syncFaqEnTranslation(
  db: Db,
  faqId: string,
  en: { question?: string | null; answer?: string | null } | null | undefined,
) {
  const data = {
    question: norm(en?.question) ?? "",
    answer: norm(en?.answer) ?? "",
  };
  const keys = ["question", "answer"] as const;
  if (!hasAnyLocalizedValue(data, keys)) {
    await db.faqTranslation.deleteMany({ where: { faqId, locale: EN } });
    return;
  }
  await db.faqTranslation.upsert({
    where: { faqId_locale: { faqId, locale: EN } },
    create: {
      faqId,
      locale: EN,
      question: data.question,
      answer: data.answer,
    },
    update: {
      question: data.question,
      answer: data.answer,
    },
  });
}

export async function syncDiscountEnTranslation(
  db: Db,
  discountId: string,
  en: { name?: string | null } | null | undefined,
) {
  const name = norm(en?.name);
  if (!name) {
    await db.discountTranslation.deleteMany({ where: { discountId, locale: EN } });
    return;
  }
  await db.discountTranslation.upsert({
    where: { discountId_locale: { discountId, locale: EN } },
    create: { discountId, locale: EN, name },
    update: { name },
  });
}

export async function syncShippingMethodEnTranslation(
  db: Db,
  methodId: string,
  en: { name?: string | null } | null | undefined,
) {
  const name = norm(en?.name);
  if (!name) {
    await db.shippingMethodTranslation.deleteMany({ where: { methodId, locale: EN } });
    return;
  }
  await db.shippingMethodTranslation.upsert({
    where: { methodId_locale: { methodId, locale: EN } },
    create: { methodId, locale: EN, name },
    update: { name },
  });
}

export async function syncShippingZoneEnTranslation(
  db: Db,
  zoneId: string,
  en: { name?: string | null } | null | undefined,
) {
  const name = norm(en?.name);
  if (!name) {
    await db.shippingZoneTranslation.deleteMany({ where: { zoneId, locale: EN } });
    return;
  }
  await db.shippingZoneTranslation.upsert({
    where: { zoneId_locale: { zoneId, locale: EN } },
    create: { zoneId, locale: EN, name },
    update: { name },
  });
}

export async function syncStoreSettingsEnTranslation(
  db: Db,
  settingsId: number,
  en: {
    storeName?: string | null;
    address?: string | null;
    defaultSeoTitle?: string | null;
    defaultSeoDescription?: string | null;
    maintenanceMessage?: string | null;
  } | null | undefined,
) {
  const data = {
    storeName: norm(en?.storeName) ?? "",
    address: norm(en?.address),
    defaultSeoTitle: norm(en?.defaultSeoTitle),
    defaultSeoDescription: norm(en?.defaultSeoDescription),
    maintenanceMessage: norm(en?.maintenanceMessage),
  };
  const keys = ["storeName", "address", "defaultSeoTitle", "defaultSeoDescription", "maintenanceMessage"] as const;
  if (!hasAnyLocalizedValue(data, keys)) {
    await db.storeSettingsTranslation.deleteMany({ where: { settingsId, locale: EN } });
    return;
  }
  await db.storeSettingsTranslation.upsert({
    where: { settingsId_locale: { settingsId, locale: EN } },
    create: {
      settingsId,
      locale: EN,
      storeName: data.storeName,
      address: data.address,
      defaultSeoTitle: data.defaultSeoTitle,
      defaultSeoDescription: data.defaultSeoDescription,
      maintenanceMessage: data.maintenanceMessage,
    },
    update: {
      storeName: data.storeName,
      address: data.address,
      defaultSeoTitle: data.defaultSeoTitle,
      defaultSeoDescription: data.defaultSeoDescription,
      maintenanceMessage: data.maintenanceMessage,
    },
  });
}

export async function syncHomepageSectionEnTranslation(
  db: Db,
  sectionId: string,
  configEn: Prisma.InputJsonValue | null | undefined,
) {
  const empty =
    configEn == null ||
    (typeof configEn === "object" &&
      configEn !== null &&
      !Array.isArray(configEn) &&
      Object.keys(configEn as object).length === 0);
  if (empty) {
    await db.homepageSectionTranslation.deleteMany({ where: { sectionId, locale: EN } });
    return;
  }
  await db.homepageSectionTranslation.upsert({
    where: { sectionId_locale: { sectionId, locale: EN } },
    create: { sectionId, locale: EN, config: configEn ?? {} },
    update: { config: configEn ?? {} },
  });
}

export async function syncProductImageEnTranslation(
  db: Db,
  imageId: string,
  alt: string | null | undefined,
) {
  const v = norm(alt);
  if (!v) {
    await db.productImageTranslation.deleteMany({ where: { imageId, locale: EN } });
    return;
  }
  await db.productImageTranslation.upsert({
    where: { imageId_locale: { imageId, locale: EN } },
    create: { imageId, locale: EN, alt: v },
    update: { alt: v },
  });
}

export async function syncProductSpecEnTranslation(
  db: Db,
  specId: string,
  en: { name?: string | null; value?: string | null } | null | undefined,
) {
  const data = {
    name: norm(en?.name) ?? "",
    value: norm(en?.value) ?? "",
  };
  const keys = ["name", "value"] as const;
  if (!hasAnyLocalizedValue(data, keys)) {
    await db.productSpecTranslation.deleteMany({ where: { specId, locale: EN } });
    return;
  }
  await db.productSpecTranslation.upsert({
    where: { specId_locale: { specId, locale: EN } },
    create: {
      specId,
      locale: EN,
      name: data.name,
      value: data.value,
    },
    update: {
      name: data.name,
      value: data.value,
    },
  });
}