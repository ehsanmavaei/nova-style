import type { MetadataRoute } from "next";
import { ProductStatus } from "@prisma/client";
import { type ShopLocale } from "@/i18n/config";
import { getLocaleModeSnapshot } from "@/server/settings/locale-mode";
import { localizeStorefrontPath } from "@/lib/i18n/storefront-path";
import { buildEntityHrefLanguages } from "@/lib/seo/page-metadata";
import { appBaseUrl } from "@/lib/seo/app-url";
import { pathsPerLocale } from "@/server/seo/locale-slug-paths";
import { prisma } from "@/server/db/prisma";

export const dynamic = "force-dynamic";

type SlugTr = { locale: string; slug: string | null };

function langMapForEntity(
  kind: "product" | "category" | "brand" | "page",
  baseSlug: string,
  translations: SlugTr[],
  enabled: readonly ShopLocale[],
): Record<string, string> {
  return buildEntityHrefLanguages(pathsPerLocale(kind, baseSlug, translations), enabled);
}

function entriesForLanguages(
  pathsByLocale: Record<ShopLocale, string>,
  languages: Record<string, string>,
  enabled: readonly ShopLocale[],
  extra?: Omit<MetadataRoute.Sitemap[number], "url" | "alternates">,
): MetadataRoute.Sitemap {
  const base = appBaseUrl();
  return enabled.map((locale) => ({
    url: `${base}${localizeStorefrontPath(pathsByLocale[locale], locale)}`,
    alternates: { languages },
    ...extra,
  }));
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { enabled } = await getLocaleModeSnapshot();
  const [products, categories, pages, brands] = await Promise.all([
    prisma.product.findMany({
      where: { deletedAt: null, status: ProductStatus.PUBLISHED },
      select: {
        slug: true,
        updatedAt: true,
        translations: { select: { locale: true, slug: true } },
      },
    }),
    prisma.category.findMany({
      where: { deletedAt: null, isActive: true },
      select: { slug: true, translations: { select: { locale: true, slug: true } } },
    }),
    prisma.page.findMany({
      where: { isPublished: true },
      select: { slug: true, translations: { select: { locale: true, slug: true } } },
    }),
    prisma.brand.findMany({
      where: { deletedAt: null, isActive: true },
      select: { slug: true, translations: { select: { locale: true, slug: true } } },
    }),
  ]);

  const base = appBaseUrl();
  const staticLanguages = buildEntityHrefLanguages({ fa: "/", en: "/" }, enabled);

  const searchLanguages = buildEntityHrefLanguages({ fa: "/search", en: "/search" }, enabled);
  const faqLanguages = buildEntityHrefLanguages({ fa: "/faq", en: "/faq" }, enabled);

  const staticExtra = [
    ...entriesForLanguages({ fa: "/", en: "/" }, staticLanguages, enabled, {
      changeFrequency: "daily",
      priority: 1,
    }),
    ...enabled.map((locale) => ({
      url: `${base}${localizeStorefrontPath("/search", locale)}`,
      alternates: { languages: searchLanguages },
      changeFrequency: "weekly" as const,
      priority: 0.5,
    })),
    ...enabled.map((locale) => ({
      url: `${base}${localizeStorefrontPath("/faq", locale)}`,
      alternates: { languages: faqLanguages },
      changeFrequency: "monthly" as const,
      priority: 0.4,
    })),
  ];

  return [
    ...staticExtra,
    ...products.flatMap((p) => {
      const paths = pathsPerLocale("product", p.slug, p.translations);
      const languages = langMapForEntity("product", p.slug, p.translations, enabled);
      return entriesForLanguages(paths, languages, enabled, {
        lastModified: p.updatedAt,
        changeFrequency: "weekly",
        priority: 0.8,
      });
    }),
    ...categories.flatMap((c) => {
      const paths = pathsPerLocale("category", c.slug, c.translations);
      const languages = langMapForEntity("category", c.slug, c.translations, enabled);
      return entriesForLanguages(paths, languages, enabled, { changeFrequency: "weekly", priority: 0.7 });
    }),
    ...brands.flatMap((b) => {
      const paths = pathsPerLocale("brand", b.slug, b.translations);
      const languages = langMapForEntity("brand", b.slug, b.translations, enabled);
      return entriesForLanguages(paths, languages, enabled, { changeFrequency: "weekly", priority: 0.6 });
    }),
    ...pages.flatMap((p) => {
      const paths = pathsPerLocale("page", p.slug, p.translations);
      const languages = langMapForEntity("page", p.slug, p.translations, enabled);
      return entriesForLanguages(paths, languages, enabled, { changeFrequency: "monthly", priority: 0.4 });
    }),
  ];
}