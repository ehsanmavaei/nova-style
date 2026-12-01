import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { bindRequestI18nFromParam } from "@/lib/i18n/locale-param";
import { buildStorefrontPageMetadata } from "@/lib/seo/storefront-page-metadata";
import { resolvePublishedPageIdBySlug } from "@/server/content/resolve-page-slug";
import { loadCmsPageById } from "@/server/storefront/load-cms-page";
import { cmsPageHrefLanguages } from "@/server/seo/entity-hreflang";

type Props = { params: Promise<{ locale: string; slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale: raw, slug } = await params;
  const locale = bindRequestI18nFromParam(raw);
  const pageId = await resolvePublishedPageIdBySlug(slug, locale);
  if (!pageId) {
    return { title: slug };
  }
  const page = await loadCmsPageById(pageId, locale);
  if (!page) {
    return { title: slug };
  }
  return buildStorefrontPageMetadata(locale, `/page/${page.slug}`, {
    title: page.seoTitle ?? page.title,
    description: page.seoDescription ?? undefined,
    hreflangLanguages: await cmsPageHrefLanguages(pageId),
  });
}

export default async function StaticContentPage({ params }: Props) {
  const { locale: raw, slug } = await params;
  const locale = bindRequestI18nFromParam(raw);
  const pageId = await resolvePublishedPageIdBySlug(slug, locale);
  if (!pageId) {
    notFound();
  }
  const page = await loadCmsPageById(pageId, locale);
  if (!page) {
    notFound();
  }
  return (
    <main className="mx-auto max-w-3xl px-4 py-10 prose prose-neutral">
      <h1>{page.title}</h1>
      <div className="whitespace-pre-wrap text-base leading-relaxed text-gray-800">{page.body}</div>
    </main>
  );
}
