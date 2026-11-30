import { z } from "zod";
import { isValidLocaleSlug } from "@/lib/admin/locale-slug";

const opt = (max: number) => z.string().max(max).optional().nullable();

const slugField = z
  .string()
  .max(200)
  .optional()
  .nullable()
  .refine((v) => v == null || v.trim() === "" || isValidLocaleSlug(v), {
    message: "invalid_locale_slug",
  });

export const productEnPayloadSchema = z
  .object({
    name: opt(300),
    shortDescription: opt(2000),
    description: opt(20000),
    seoTitle: opt(500),
    seoDescription: opt(1000),
    slug: slugField,
  })
  .optional();

export const categoryEnPayloadSchema = z
  .object({
    name: opt(200),
    description: opt(5000),
    seoTitle: opt(500),
    seoDescription: opt(1000),
    slug: slugField,
  })
  .optional();

export const brandEnPayloadSchema = categoryEnPayloadSchema;

export const simpleNameEnSchema = z.object({ name: opt(200) }).optional();

export const bannerEnPayloadSchema = z
  .object({
    title: opt(200),
    subtitle: opt(300),
    ctaLabel: opt(80),
  })
  .optional();

export const menuItemEnPayloadSchema = z.object({ label: opt(200) }).optional();

export const pageEnPayloadSchema = z
  .object({
    title: opt(300),
    body: opt(50000),
    seoTitle: opt(500),
    seoDescription: opt(1000),
    slug: slugField,
  })
  .optional();

export const faqEnPayloadSchema = z
  .object({
    question: opt(500),
    answer: opt(20000),
  })
  .optional();

export const storeSettingsEnPayloadSchema = z
  .object({
    storeName: opt(200),
    address: opt(500),
    defaultSeoTitle: opt(500),
    defaultSeoDescription: opt(1000),
    maintenanceMessage: opt(2000),
  })
  .optional();

export const attributeValueEnSchema = z.object({ value: opt(200) }).optional();

export const attributeEnPayloadSchema = simpleNameEnSchema;

export const imageEnAltPayloadSchema = z.object({ alt: opt(500) }).optional();

export const productSpecEnPayloadSchema = z
  .object({
    name: opt(200),
    value: opt(500),
  })
  .optional();

export const homepageSectionEnPayloadSchema = z
  .object({
    config: z.record(z.string(), z.unknown()).optional(),
  })
  .optional();

export const tagEnPayloadSchema = simpleNameEnSchema;