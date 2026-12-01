import type { LocaleMode } from "@/lib/i18n/locale-mode";
import { contentPrimaryLocale } from "@/lib/i18n/locale-mode";
import type { Db } from "./sync-fa";
import {
  upsertBannerFaTranslation,
  upsertBrandFaTranslation,
  upsertCategoryFaTranslation,
  upsertDiscountFaTranslation,
  upsertFaqFaTranslation,
  upsertPageFaTranslation,
  upsertProductFaTranslationDb,
  upsertShippingMethodFaTranslation,
  upsertShippingZoneFaTranslation,
  upsertStoreSettingsFaTranslation,
} from "./sync-fa";
import {
  syncBannerEnTranslation,
  syncBrandEnTranslation,
  syncCategoryEnTranslation,
  syncDiscountEnTranslation,
  syncFaqEnTranslation,
  syncPageEnTranslation,
  syncProductEnTranslation,
  syncShippingMethodEnTranslation,
  syncShippingZoneEnTranslation,
  syncStoreSettingsEnTranslation,
} from "./sync-en";
import { upsertSmsTemplateFaTranslation } from "@/server/sms/sync-fa-sms";
import { syncSmsTemplateEnTranslation } from "@/server/sms/sync-en-sms";

export function allowsSecondaryLocaleSync(mode: LocaleMode): boolean {
  return mode === "BOTH";
}

export async function syncProductPrimaryFromBase(
  db: Db,
  mode: LocaleMode,
  product: {
    id: string;
    slug: string;
    name: string;
    shortDescription: string | null;
    description: string | null;
    seoTitle: string | null;
    seoDescription: string | null;
    normalizedName: string;
  },
): Promise<void> {
  if (contentPrimaryLocale(mode) === "fa") {
    await upsertProductFaTranslationDb(db, product);
    return;
  }
  await syncProductEnTranslation(db, product.id, {
    name: product.name,
    shortDescription: product.shortDescription,
    description: product.description,
    seoTitle: product.seoTitle,
    seoDescription: product.seoDescription,
    slug: product.slug,
  });
}

export async function syncCategoryPrimaryFromBase(
  db: Db,
  mode: LocaleMode,
  row: {
    id: string;
    name: string;
    slug: string;
    description?: string | null;
    seoTitle?: string | null;
    seoDescription?: string | null;
  },
): Promise<void> {
  if (contentPrimaryLocale(mode) === "fa") {
    await upsertCategoryFaTranslation(db, row);
    return;
  }
  await syncCategoryEnTranslation(db, row.id, {
    name: row.name,
    description: row.description,
    seoTitle: row.seoTitle,
    seoDescription: row.seoDescription,
    slug: row.slug,
  });
}

export async function syncBrandPrimaryFromBase(
  db: Db,
  mode: LocaleMode,
  row: {
    id: string;
    name: string;
    slug: string;
    description?: string | null;
    seoTitle?: string | null;
    seoDescription?: string | null;
  },
): Promise<void> {
  if (contentPrimaryLocale(mode) === "fa") {
    await upsertBrandFaTranslation(db, row);
    return;
  }
  await syncBrandEnTranslation(db, row.id, {
    name: row.name,
    description: row.description,
    seoTitle: row.seoTitle,
    seoDescription: row.seoDescription,
    slug: row.slug,
  });
}

export async function syncPagePrimaryFromBase(
  db: Db,
  mode: LocaleMode,
  row: { id: string; title: string; body: string; slug: string },
): Promise<void> {
  if (contentPrimaryLocale(mode) === "fa") {
    await upsertPageFaTranslation(db, row);
    return;
  }
  await syncPageEnTranslation(db, row.id, {
    title: row.title,
    body: row.body,
    slug: row.slug,
  });
}

export async function syncFaqPrimaryFromBase(
  db: Db,
  mode: LocaleMode,
  row: { id: string; question: string; answer: string },
): Promise<void> {
  if (contentPrimaryLocale(mode) === "fa") {
    await upsertFaqFaTranslation(db, row);
    return;
  }
  await syncFaqEnTranslation(db, row.id, {
    question: row.question,
    answer: row.answer,
  });
}

export async function syncBannerPrimaryFromBase(
  db: Db,
  mode: LocaleMode,
  row: { id: string; title: string; subtitle?: string | null; ctaLabel?: string | null },
): Promise<void> {
  if (contentPrimaryLocale(mode) === "fa") {
    await upsertBannerFaTranslation(db, row);
    return;
  }
  await syncBannerEnTranslation(db, row.id, {
    title: row.title,
    subtitle: row.subtitle,
    ctaLabel: row.ctaLabel,
  });
}

export async function syncDiscountPrimaryFromBase(
  db: Db,
  mode: LocaleMode,
  row: { id: string; name: string },
): Promise<void> {
  if (contentPrimaryLocale(mode) === "fa") {
    await upsertDiscountFaTranslation(db, row);
    return;
  }
  await syncDiscountEnTranslation(db, row.id, { name: row.name });
}

export async function syncShippingMethodPrimaryFromBase(
  db: Db,
  mode: LocaleMode,
  row: { id: string; name: string },
): Promise<void> {
  if (contentPrimaryLocale(mode) === "fa") {
    await upsertShippingMethodFaTranslation(db, row);
    return;
  }
  await syncShippingMethodEnTranslation(db, row.id, { name: row.name });
}

export async function syncShippingZonePrimaryFromBase(
  db: Db,
  mode: LocaleMode,
  row: { id: string; name: string },
): Promise<void> {
  if (contentPrimaryLocale(mode) === "fa") {
    await upsertShippingZoneFaTranslation(db, row);
    return;
  }
  await syncShippingZoneEnTranslation(db, row.id, { name: row.name });
}

export async function syncStoreSettingsPrimaryFromBase(
  db: Db,
  mode: LocaleMode,
  row: {
    id: number;
    storeName: string;
    address: string | null;
    defaultSeoTitle: string | null;
    defaultSeoDescription: string | null;
    maintenanceMessage: string | null;
  },
): Promise<void> {
  if (contentPrimaryLocale(mode) === "fa") {
    await upsertStoreSettingsFaTranslation(db, row);
    return;
  }
  await syncStoreSettingsEnTranslation(db, row.id, {
    storeName: row.storeName,
    address: row.address,
    defaultSeoTitle: row.defaultSeoTitle,
    defaultSeoDescription: row.defaultSeoDescription,
    maintenanceMessage: row.maintenanceMessage,
  });
}

export async function syncSmsTemplatePrimaryFromBase(
  db: Db,
  mode: LocaleMode,
  templateId: string,
  body: string,
): Promise<void> {
  if (contentPrimaryLocale(mode) === "fa") {
    await upsertSmsTemplateFaTranslation(db, templateId, body);
    return;
  }
  await syncSmsTemplateEnTranslation(db, templateId, body);
}