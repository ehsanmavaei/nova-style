import { BannerPlacement, HomepageSectionType, ProductStatus } from "@prisma/client";
import { describe, expect, it } from "vitest";
import { prisma } from "@/server/db/prisma";
import { upsertBrandFaTranslation, upsertTagFaTranslation, upsertHomepageSectionFaTranslation } from "@/server/content/sync-fa";
import {
  syncBrandEnTranslation,
  syncTagEnTranslation,
  syncBannerEnTranslation,
  syncMenuItemEnTranslation,
  syncAttributeEnTranslation,
  syncHomepageSectionEnTranslation,
  syncProductImageEnTranslation,
  syncProductSpecEnTranslation,
} from "@/server/content/sync-en";
import { updateProductImageAlt } from "@/server/catalog/product-images";
import { updateProductSpec } from "@/server/catalog/product-specs";
import { createProduct } from "@/server/catalog/products";
import { upsertBannerFaTranslation } from "@/server/content/sync-fa";
import { upsertMenuItemFaTranslation } from "@/server/content/sync-fa";
import { upsertAttributeFaTranslation } from "@/server/content/sync-fa";

async function brandNoEnTouch() {
  const suffix = `en-preserve-brand-${Date.now()}`;
  const brand = await prisma.$transaction(async (tx) => {
    const row = await tx.brand.create({
      data: { name: `برند ${suffix}`, slug: `brand-${suffix}`, isActive: true },
    });
    await upsertBrandFaTranslation(tx, row);
    await syncBrandEnTranslation(tx, row.id, { name: "Brand EN" });
    return row;
  });
  await prisma.$transaction(async (tx) => {
    const row = await tx.brand.update({
      where: { id: brand.id },
      data: { name: `برند ${suffix} ویرایش` },
    });
    await upsertBrandFaTranslation(tx, row);
  });
  const en = await prisma.brandTranslation.findUnique({
    where: { brandId_locale: { brandId: brand.id, locale: "en" } },
  });
  expect(en?.name).toBe("Brand EN");
  await prisma.brand.delete({ where: { id: brand.id } });
}

async function tagNoEnTouch() {
  const suffix = `tag-${Date.now()}`;
  const tag = await prisma.$transaction(async (tx) => {
    const row = await tx.tag.create({ data: { name: `تگ ${suffix}`, slug: `tag-${suffix}` } });
    await upsertTagFaTranslation(tx, row);
    await syncTagEnTranslation(tx, row.id, { name: "Tag EN" });
    return row;
  });
  await prisma.$transaction(async (tx) => {
    const row = await tx.tag.update({ where: { id: tag.id }, data: { name: `تگ ${suffix} ۲` } });
    await upsertTagFaTranslation(tx, row);
  });
  const en = await prisma.tagTranslation.findUnique({
    where: { tagId_locale: { tagId: tag.id, locale: "en" } },
  });
  expect(en?.name).toBe("Tag EN");
  await prisma.tag.delete({ where: { id: tag.id } });
}

async function homepageNoEnTouch() {
  const section = await prisma.$transaction(async (tx) => {
    const row = await tx.homepageSection.create({
      data: { type: HomepageSectionType.TRUST, sortOrder: 99, isVisible: false, config: {} },
    });
    await upsertHomepageSectionFaTranslation(tx, { id: row.id, config: {} });
    await syncHomepageSectionEnTranslation(tx, row.id, { title: "Trust EN" });
    return row;
  });
  await prisma.$transaction(async (tx) => {
    const row = await tx.homepageSection.update({
      where: { id: section.id },
      data: { config: { title: "اعتماد" } },
    });
    await upsertHomepageSectionFaTranslation(tx, {
      id: row.id,
      config: row.config as import("@prisma/client").Prisma.InputJsonValue,
    });
  });
  const en = await prisma.homepageSectionTranslation.findUnique({
    where: { sectionId_locale: { sectionId: section.id, locale: "en" } },
  });
  expect((en?.config as { title?: string })?.title).toBe("Trust EN");
  await prisma.homepageSection.delete({ where: { id: section.id } });
}

async function productImageAltNoEnTouch() {
  const category = await prisma.category.findFirstOrThrow({ where: { deletedAt: null } });
  const slug = `img-en-${Date.now()}`;
  const product = await createProduct({
    name: "محصول تصویر",
    slug,
    primaryCategoryId: category.id,
    status: ProductStatus.DRAFT,
    variants: [{ sku: `SKU-${slug}`, price: 1000, onHand: 1 }],
  });
  const img = await prisma.productImage.create({
    data: {
      productId: product.id,
      alt: "فارسی",
      sortOrder: 0,
      keyThumb: "products/x/thumb.webp",
      keyMd: "products/x/md.webp",
      keyLg: "products/x/lg.webp",
      width: 1,
      height: 1,
    },
  });
  await prisma.$transaction(async (tx) => {
    await syncProductImageEnTranslation(tx, img.id, "Alt EN");
  });
  await updateProductImageAlt(product.id, img.id, "فارسی ویرایش");
  const en = await prisma.productImageTranslation.findUnique({
    where: { imageId_locale: { imageId: img.id, locale: "en" } },
  });
  expect(en?.alt).toBe("Alt EN");
  await prisma.productImage.delete({ where: { id: img.id } });
  await prisma.product.delete({ where: { id: product.id } });
}

async function productSpecNoEnTouch() {
  const category = await prisma.category.findFirstOrThrow({ where: { deletedAt: null } });
  const slug = `spec-en-${Date.now()}`;
  const product = await createProduct({
    name: "محصول مشخصات",
    slug,
    primaryCategoryId: category.id,
    status: ProductStatus.DRAFT,
    variants: [{ sku: `SKU-${slug}`, price: 1000, onHand: 1 }],
  });
  const spec = await prisma.productSpec.create({
    data: { productId: product.id, name: "جنس", value: "پنبه", sortOrder: 0 },
  });
  await prisma.$transaction(async (tx) => {
    await syncProductSpecEnTranslation(tx, spec.id, { name: "Material", value: "Cotton" });
  });
  const ok = await updateProductSpec(product.id, spec.id, { name: "جنس", value: "نخ" });
  expect(ok).toBe(true);
  const en = await prisma.productSpecTranslation.findUnique({
    where: { specId_locale: { specId: spec.id, locale: "en" } },
  });
  expect(en?.value).toBe("Cotton");
  await prisma.productSpec.delete({ where: { id: spec.id } });
  await prisma.product.delete({ where: { id: product.id } });
}

describe("admin B forms EN preserve on noop FA save", () => {
  it("brand", async () => brandNoEnTouch());
  it("tag", async () => tagNoEnTouch());
  it("homepage section", async () => homepageNoEnTouch());
  it("product image alt", async () => productImageAltNoEnTouch());
  it("product spec", async () => productSpecNoEnTouch());

  it("banner", async () => {
    const suffix = `banner-${Date.now()}`;
    const banner = await prisma.$transaction(async (tx) => {
      const row = await tx.banner.create({
        data: {
          title: `بنر ${suffix}`,
          imageKey: "banners/x.webp",
          sortOrder: 0,
          isActive: true,
          placement: BannerPlacement.HERO,
        },
      });
      await upsertBannerFaTranslation(tx, row);
      await syncBannerEnTranslation(tx, row.id, { title: "Banner EN" });
      return row;
    });
    await prisma.$transaction(async (tx) => {
      const row = await tx.banner.update({
        where: { id: banner.id },
        data: { title: `بنر ${suffix} ۲` },
      });
      await upsertBannerFaTranslation(tx, row);
    });
    const en = await prisma.bannerTranslation.findUnique({
      where: { bannerId_locale: { bannerId: banner.id, locale: "en" } },
    });
    expect(en?.title).toBe("Banner EN");
    await prisma.banner.delete({ where: { id: banner.id } });
  });

  it("menu item", async () => {
    const menu = await prisma.menu.findFirstOrThrow();
    const item = await prisma.$transaction(async (tx) => {
      const row = await tx.menuItem.create({
        data: { menuId: menu.id, label: "منو", href: "/", sortOrder: 99, isActive: true },
      });
      await upsertMenuItemFaTranslation(tx, row);
      await syncMenuItemEnTranslation(tx, row.id, { label: "Menu EN" });
      return row;
    });
    await prisma.$transaction(async (tx) => {
      const row = await tx.menuItem.update({ where: { id: item.id }, data: { label: "منو ۲" } });
      await upsertMenuItemFaTranslation(tx, row);
    });
    const en = await prisma.menuItemTranslation.findUnique({
      where: { menuItemId_locale: { menuItemId: item.id, locale: "en" } },
    });
    expect(en?.label).toBe("Menu EN");
    await prisma.menuItem.delete({ where: { id: item.id } });
  });

  it("attribute", async () => {
    const suffix = `attr-${Date.now()}`;
    const attr = await prisma.$transaction(async (tx) => {
      const row = await tx.attribute.create({
        data: { name: `ویژگی ${suffix}`, slug: `attr-${suffix}` },
      });
      await upsertAttributeFaTranslation(tx, row);
      await syncAttributeEnTranslation(tx, row.id, { name: "Attr EN" });
      return row;
    });
    await prisma.$transaction(async (tx) => {
      const row = await tx.attribute.update({
        where: { id: attr.id },
        data: { name: `ویژگی ${suffix} ۲` },
      });
      await upsertAttributeFaTranslation(tx, row);
    });
    const en = await prisma.attributeTranslation.findUnique({
      where: { attributeId_locale: { attributeId: attr.id, locale: "en" } },
    });
    expect(en?.name).toBe("Attr EN");
    await prisma.attribute.delete({ where: { id: attr.id } });
  });
});