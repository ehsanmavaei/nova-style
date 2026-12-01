import { ProductStatus } from "@prisma/client";
import { normalizeProductSearchName, normalizeEnglishSearchName } from "@/lib/persian/normalize-text";
import { upsertProductImageFaTranslation } from "@/server/content/sync-fa";
import { allowsSecondaryLocaleSync, syncProductPrimaryFromBase } from "@/server/content/sync-primary-locale";
import { prisma } from "@/server/db/prisma";
import { fetchRemoteImageBuffer } from "@/lib/catalog/image-url";
import { processAndStoreProductImage } from "@/server/storage/image-pipeline";
import JSZip from "jszip";
import type { ParsedProductGroup } from "./validate";
import { readZipImageEntry } from "./zip-archive";
import { getLocaleMode } from "@/server/settings/locale-mode";

export async function importValidatedCatalog(
  groups: ParsedProductGroup[],
  zipBuffer: Buffer | null,
): Promise<void> {
  const localeMode = await getLocaleMode();
  const importEnTranslations = allowsSecondaryLocaleSync(localeMode);
  const zip = zipBuffer ? await JSZip.loadAsync(zipBuffer) : null;
  const valueByAttrSlug = new Map<string, Map<string, string>>();
  const attrs = await prisma.attribute.findMany({
    include: { values: true },
  });
  for (const a of attrs) {
    const m = new Map<string, string>();
    for (const v of a.values) {
      m.set(v.slug, v.id);
    }
    valueByAttrSlug.set(a.slug, m);
  }

  await prisma.$transaction(async (tx) => {
    for (const group of groups) {
      const category = await tx.category.findFirst({
        where: { slug: group.categorySlug, deletedAt: null },
      });
      if (!category) {
        throw new Error("category_missing");
      }
      let brandId: string | null = null;
      if (group.brandSlug) {
        const brand = await tx.brand.findFirst({
          where: { slug: group.brandSlug, deletedAt: null },
        });
        brandId = brand?.id ?? null;
      }

      const publishedAt =
        group.productStatus === ProductStatus.PUBLISHED ? new Date() : null;

      const product = await tx.product.create({
        data: {
          name: group.productName,
          slug: group.productSlug,
          normalizedName: normalizeProductSearchName(group.productName),
          primaryCategoryId: category.id,
          brandId,
          status: group.productStatus,
          publishedAt,
          shortDescription: group.shortDescription || null,
          description: group.description || null,
          categories: { create: { categoryId: category.id } },
        },
      });
      await syncProductPrimaryFromBase(tx, localeMode, {
        id: product.id,
        slug: product.slug,
        name: product.name,
        shortDescription: product.shortDescription,
        description: product.description,
        seoTitle: product.seoTitle,
        seoDescription: product.seoDescription,
        normalizedName: product.normalizedName,
      });
      if (importEnTranslations && group.nameEn) {
        await tx.productTranslation.upsert({
          where: { productId_locale: { productId: product.id, locale: "en" } },
          create: {
            productId: product.id,
            locale: "en",
            name: group.nameEn,
            shortDescription: group.shortDescriptionEn ?? null,
            description: group.descriptionEn ?? null,
            normalizedName: normalizeEnglishSearchName(group.nameEn),
            slug: group.slugEn ?? null,
          },
          update: {
            name: group.nameEn,
            shortDescription: group.shortDescriptionEn ?? null,
            description: group.descriptionEn ?? null,
            normalizedName: normalizeEnglishSearchName(group.nameEn),
            slug: group.slugEn ?? null,
          },
        });
      }

      const imageBuffers: { buffer: Buffer; sortOrder: number }[] = [];
      let imageOrder = 0;
      const firstImages = group.variants[0]?.images ?? [];
      for (const ref of firstImages) {
        let buffer: Buffer;
        if (ref.startsWith("http://") || ref.startsWith("https://")) {
          buffer = await fetchRemoteImageBuffer(ref);
        } else if (zip) {
          const entry = readZipImageEntry(zip, ref);
          if (!entry) {
            throw new Error(`zip_missing:${ref}`);
          }
          buffer = Buffer.from(await entry.async("arraybuffer"));
        } else {
          throw new Error(`image_ref_without_zip:${ref}`);
        }
        imageBuffers.push({ buffer, sortOrder: imageOrder });
        imageOrder += 1;
      }

      for (const { buffer, sortOrder } of imageBuffers) {
        const processed = await processAndStoreProductImage(buffer);
        const img = await tx.productImage.create({
          data: {
            productId: product.id,
            sortOrder,
            alt: product.name,
            width: processed.width,
            height: processed.height,
            keyThumb: processed.keyThumb,
            keyMd: processed.keyMd,
            keyLg: processed.keyLg,
          },
        });
        await upsertProductImageFaTranslation(tx, img);
      }

      let variantOrder = 0;
      for (const variant of group.variants) {
        const created = await tx.productVariant.create({
          data: {
            productId: product.id,
            sku: variant.sku,
            price: variant.price,
            salePrice: variant.salePrice,
            saleStartsAt: variant.saleStartsAt,
            saleEndsAt: variant.saleEndsAt,
            onHand: variant.onHand,
            sortOrder: variantOrder,
          },
        });
        variantOrder += 1;

        const valueIds: string[] = [];
        for (const [attrSlug, valueSlug] of Object.entries(variant.options)) {
          const id = valueByAttrSlug.get(attrSlug)?.get(valueSlug);
          if (id) {
            valueIds.push(id);
          }
        }
        if (valueIds.length > 0) {
          await tx.variantValue.createMany({
            data: valueIds.map((attributeValueId) => ({
              variantId: created.id,
              attributeValueId,
            })),
          });
        }
      }
    }
  });
}
