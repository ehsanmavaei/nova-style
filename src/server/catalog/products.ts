import { ProductStatus } from "@prisma/client";
import { normalizeProductSearchName } from "@/lib/persian/normalize-text";
import { slugifyPersian } from "@/lib/catalog/slug";
import { prisma } from "@/server/db/prisma";
import { recordProductSlugRedirect } from "./slug-redirect";
import { invalidateProduct } from "@/server/cache/invalidate-product";
import { logActivity } from "@/server/activity/write";
import { upsertProductFaTranslation } from "@/server/content/sync-fa-product";
import {
  type Db,
  upsertProductImageFaTranslation,
  upsertProductSpecFaTranslation,
} from "@/server/content/sync-fa";
import { assertProductLocaleSlugUnique, LocaleSlugConflictError } from "@/server/content/locale-slug-conflict";
import { syncProductEnTranslation, syncProductImageEnTranslation, type ProductEnInput } from "@/server/content/sync-en";
import {
  allowsSecondaryLocaleSync,
  syncProductPrimaryFromBase,
} from "@/server/content/sync-primary-locale";
import { getLocaleMode } from "@/server/settings/locale-mode";
import { contentPrimaryLocale } from "@/lib/i18n/locale-mode";
import { t } from "@/lib/i18n";

export type VariantInput = {
  id?: string;
  sku: string;
  price: number;
  salePrice?: number | null;
  saleStartsAt?: string | null;
  saleEndsAt?: string | null;
  onHand: number;
  isActive?: boolean;
  sortOrder?: number;
};

export type ProductWriteInput = {
  name: string;
  slug?: string;
  primaryCategoryId: string;
  brandId?: string | null;
  status: ProductStatus;
  scheduledAt?: string | null;
  shortDescription?: string;
  description?: string;
  seoTitle?: string | null;
  seoDescription?: string | null;
  en?: ProductEnInput | null;
  variants: VariantInput[];
};

export { LocaleSlugConflictError };

function parseOptionalDate(s: string | null | undefined): Date | null {
  if (!s) {
    return null;
  }
  const d = new Date(s);
  return Number.isNaN(d.getTime()) ? null : d;
}

export async function createProduct(input: ProductWriteInput) {
  const localeMode = await getLocaleMode();
  const slug = input.slug?.trim() || slugifyPersian(input.name);
  const publishedAt = input.status === ProductStatus.PUBLISHED ? new Date() : null;
  const created = await prisma.$transaction(async (tx) => {
    const row = await tx.product.create({
      data: {
        name: input.name.trim(),
        slug,
        normalizedName: normalizeProductSearchName(input.name),
        primaryCategoryId: input.primaryCategoryId,
        brandId: input.brandId ?? null,
        status: input.status,
        scheduledAt:
          input.status === ProductStatus.SCHEDULED ? parseOptionalDate(input.scheduledAt) : null,
        publishedAt,
        shortDescription: input.shortDescription?.trim() || null,
        description: input.description?.trim() || null,
        seoTitle: input.seoTitle?.trim() || null,
        seoDescription: input.seoDescription?.trim() || null,
        categories: { create: { categoryId: input.primaryCategoryId } },
        variants: {
          create: input.variants.map((v, idx) => ({
            sku: v.sku.trim(),
            price: v.price,
            salePrice: v.salePrice ?? null,
            saleStartsAt: parseOptionalDate(v.saleStartsAt),
            saleEndsAt: parseOptionalDate(v.saleEndsAt),
            onHand: v.onHand,
            isActive: v.isActive ?? true,
            sortOrder: v.sortOrder ?? idx,
          })),
        },
      },
      include: { variants: true },
    });
    await syncProductPrimaryFromBase(tx, localeMode, {
      id: row.id,
      slug: row.slug,
      name: row.name,
      shortDescription: row.shortDescription,
      description: row.description,
      seoTitle: row.seoTitle,
      seoDescription: row.seoDescription,
      normalizedName: row.normalizedName,
    });
    if (allowsSecondaryLocaleSync(localeMode) && input.en !== undefined) {
      await assertProductLocaleSlugUnique(tx, "en", input.en?.slug, row.id);
      await syncProductEnTranslation(tx, row.id, input.en);
    }
    return row;
  });
  return created;
}

export async function updateProduct(id: string, input: ProductWriteInput, staffId?: string) {
  const localeMode = await getLocaleMode();
  const existing = await prisma.product.findFirst({
    where: { id, deletedAt: null },
    include: { variants: { where: { deletedAt: null } } },
  });
  if (!existing) {
    return null;
  }
  const slug = input.slug?.trim() || existing.slug;
  if (slug !== existing.slug) {
    await recordProductSlugRedirect(existing.slug, slug);
    const localeSlugs = await prisma.productTranslation.findMany({
      where: { productId: id, slug: { not: null } },
      select: { slug: true },
    });
    for (const row of localeSlugs) {
      if (row.slug && row.slug !== slug) {
        await recordProductSlugRedirect(row.slug, slug);
      }
    }
  }
  const publishedAt =
    input.status === ProductStatus.PUBLISHED && !existing.publishedAt ? new Date() : existing.publishedAt;

  await prisma.$transaction(async (tx) => {
    await tx.product.update({
      where: { id },
      data: {
        name: input.name.trim(),
        slug,
        normalizedName: normalizeProductSearchName(input.name),
        primaryCategoryId: input.primaryCategoryId,
        brandId: input.brandId ?? null,
        status: input.status,
        scheduledAt:
          input.status === ProductStatus.SCHEDULED ? parseOptionalDate(input.scheduledAt) : null,
        publishedAt,
        shortDescription: input.shortDescription?.trim() || null,
        description: input.description?.trim() || null,
        seoTitle: input.seoTitle?.trim() || null,
        seoDescription: input.seoDescription?.trim() || null,
      },
    });

    const incomingIds = new Set(input.variants.map((v) => v.id).filter(Boolean) as string[]);
    for (const old of existing.variants) {
      if (!incomingIds.has(old.id)) {
        await tx.productVariant.update({
          where: { id: old.id },
          data: { deletedAt: new Date(), isActive: false },
        });
      }
    }

    for (const [idx, v] of input.variants.entries()) {
      const data = {
        sku: v.sku.trim(),
        price: v.price,
        salePrice: v.salePrice ?? null,
        saleStartsAt: parseOptionalDate(v.saleStartsAt),
        saleEndsAt: parseOptionalDate(v.saleEndsAt),
        onHand: v.onHand,
        isActive: v.isActive ?? true,
        sortOrder: v.sortOrder ?? idx,
      };
      if (v.id) {
        await tx.productVariant.update({ where: { id: v.id }, data });
      } else {
        await tx.productVariant.create({
          data: { ...data, productId: id },
        });
      }
    }

    const synced = await tx.product.findUnique({ where: { id } });
    if (synced) {
      await syncProductPrimaryFromBase(tx, localeMode, {
        id: synced.id,
        slug: synced.slug,
        name: synced.name,
        shortDescription: synced.shortDescription,
        description: synced.description,
        seoTitle: synced.seoTitle,
        seoDescription: synced.seoDescription,
        normalizedName: synced.normalizedName,
      });
      if (allowsSecondaryLocaleSync(localeMode) && input.en !== undefined) {
        await assertProductLocaleSlugUnique(tx, "en", input.en?.slug, id);
        await syncProductEnTranslation(tx, id, input.en);
      }
    }
  });

  const item = await prisma.product.findUnique({
    where: { id },
    include: { variants: { where: { deletedAt: null }, orderBy: { sortOrder: "asc" } } },
  });
  if (item) {
    await upsertProductFaTranslation({
      id: item.id,
      name: item.name,
      shortDescription: item.shortDescription,
      description: item.description,
      seoTitle: item.seoTitle,
      seoDescription: item.seoDescription,
      normalizedName: item.normalizedName,
    });
    await invalidateProduct(item.id, item.slug, existing.slug);
  }
  if (staffId && item) {
    await logActivity({
      staffId,
      action: "update",
      entityType: "product",
      entityId: id,
      diff: {
        name: input.name,
        status: input.status,
        variants: input.variants.map((v) => ({
          id: v.id,
          sku: v.sku,
          price: v.price,
          onHand: v.onHand,
        })),
      },
    });
  }
  return item;
}

export async function softDeleteProduct(id: string): Promise<boolean> {
  const row = await prisma.product.findFirst({ where: { id, deletedAt: null } });
  if (!row) {
    return false;
  }
  const now = new Date();
  await prisma.$transaction([
    prisma.product.update({ where: { id }, data: { deletedAt: now } }),
    prisma.productVariant.updateMany({
      where: { productId: id, deletedAt: null },
      data: { deletedAt: now, isActive: false },
    }),
  ]);
  return true;
}

async function uniqueProductTranslationSlug(
  db: Db,
  locale: string,
  base: string | null | undefined,
  suffix: string,
) {
  if (!base?.trim()) return null;
  let candidate = `${base}-copy-${suffix}`;
  for (let i = 0; i < 8; i++) {
    const clash = await db.productTranslation.findFirst({
      where: { locale: locale as "fa" | "en", slug: candidate },
      select: { id: true },
    });
    if (!clash) return candidate;
    candidate = `${base}-copy-${suffix}-${i + 1}`;
  }
  return `${base}-copy-${suffix}-${Date.now()}`;
}

export async function duplicateProduct(id: string) {
  const localeMode = await getLocaleMode();
  const contentPrimary = contentPrimaryLocale(localeMode);
  const source = await prisma.product.findFirst({
    where: { id, deletedAt: null },
    include: {
      translations: true,
      specs: { include: { translations: true } },
      variants: { where: { deletedAt: null } },
      images: { orderBy: { sortOrder: "asc" }, include: { translations: true } },
      categories: true,
    },
  });
  if (!source) {
    return null;
  }
  const suffix = String(Date.now());
  const newSlug = `${source.slug}-copy-${suffix}`;
  const copyTag = t("catalog.products.duplicate");

  return prisma.$transaction(async (tx) => {
    const created = await tx.product.create({
      data: {
        name: `${source.name} (${copyTag})`,
        slug: newSlug,
        normalizedName: normalizeProductSearchName(source.name),
        primaryCategoryId: source.primaryCategoryId,
        brandId: source.brandId,
        status: ProductStatus.DRAFT,
        shortDescription: source.shortDescription,
        description: source.description,
        seoTitle: source.seoTitle,
        seoDescription: source.seoDescription,
        categories: {
          create: source.categories.map((c) => ({ categoryId: c.categoryId })),
        },
        variants: {
          create: source.variants.map((v, idx) => ({
            sku: `${v.sku}-copy-${suffix}-${idx + 1}`,
            price: v.price,
            salePrice: v.salePrice,
            saleStartsAt: v.saleStartsAt,
            saleEndsAt: v.saleEndsAt,
            onHand: 0,
            sortOrder: idx,
          })),
        },
      },
      include: { variants: true },
    });

    const srcPrimary = source.translations.find((t) => t.locale === contentPrimary);
    const primaryName = srcPrimary?.name ?? source.name;
    const stampedName = primaryName.includes(`(${copyTag})`) ? primaryName : `${primaryName} (${copyTag})`;
    await tx.product.update({
      where: { id: created.id },
      data: {
        name: stampedName,
        normalizedName: normalizeProductSearchName(stampedName),
      },
    });
    const withStamp = await tx.product.findUniqueOrThrow({ where: { id: created.id } });
    await syncProductPrimaryFromBase(tx, localeMode, {
      id: withStamp.id,
      slug: withStamp.slug,
      name: withStamp.name,
      shortDescription: withStamp.shortDescription,
      description: withStamp.description,
      seoTitle: withStamp.seoTitle,
      seoDescription: withStamp.seoDescription,
      normalizedName: withStamp.normalizedName,
    });
  if (allowsSecondaryLocaleSync(localeMode)) {
      for (const tr of source.translations) {
        if (tr.locale === contentPrimary) continue;
        const localeSlug = await uniqueProductTranslationSlug(tx, tr.locale, tr.slug, suffix);
        await tx.productTranslation.create({
          data: {
            productId: created.id,
            locale: tr.locale,
            name: tr.name,
            shortDescription: tr.shortDescription,
            description: tr.description,
            seoTitle: tr.seoTitle,
            seoDescription: tr.seoDescription,
            normalizedName: tr.normalizedName,
            slug: localeSlug,
          },
        });
      }
    }

    for (const img of source.images) {
      const newImg = await tx.productImage.create({
        data: {
          productId: created.id,
          alt: img.alt,
          sortOrder: img.sortOrder,
          width: img.width,
          height: img.height,
          keyThumb: img.keyThumb,
          keyMd: img.keyMd,
          keyLg: img.keyLg,
        },
      });
      for (const tr of img.translations) {
        await tx.productImageTranslation.create({
          data: { imageId: newImg.id, locale: tr.locale, alt: tr.alt },
        });
      }
      if (img.translations.length === 0) {
        await upsertProductImageFaTranslation(tx, newImg);
      }
    }

    for (const spec of source.specs) {
      const newSpec = await tx.productSpec.create({
        data: {
          productId: created.id,
          name: spec.name,
          value: spec.value,
          sortOrder: spec.sortOrder,
        },
      });
      for (const tr of spec.translations) {
        await tx.productSpecTranslation.create({
          data: { specId: newSpec.id, locale: tr.locale, name: tr.name, value: tr.value },
        });
      }
      if (spec.translations.length === 0) {
        await upsertProductSpecFaTranslation(tx, { id: newSpec.id, name: newSpec.name, value: newSpec.value });
      }
    }

    return created;
  });
}

export async function attachProductImage(
  productId: string,
  processed: { keyThumb: string; keyMd: string; keyLg: string; width: number; height: number },
  alt: string,
  enAlt?: string | null,
) {
  const max = await prisma.productImage.aggregate({
    where: { productId },
    _max: { sortOrder: true },
  });
  return prisma.$transaction(async (tx) => {
    const img = await tx.productImage.create({
      data: {
        productId,
        alt,
        sortOrder: (max._max.sortOrder ?? -1) + 1,
        width: processed.width,
        height: processed.height,
        keyThumb: processed.keyThumb,
        keyMd: processed.keyMd,
        keyLg: processed.keyLg,
      },
    });
    await upsertProductImageFaTranslation(tx, img);
    if (enAlt !== undefined) {
      await syncProductImageEnTranslation(tx, img.id, enAlt);
    }
    return img;
  });
}
