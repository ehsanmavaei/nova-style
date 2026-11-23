import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { bindRequestI18nFromParam } from "@/lib/i18n/locale-param";
import { buildStorefrontMetadata } from "@/lib/seo/page-metadata";
import { prisma } from "@/server/db/prisma";

type Props = { params: Promise<{ locale: string; slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale: raw, slug } = await params;
  const locale = bindRequestI18nFromParam(raw);
  const page = await prisma.page.findUnique({ where: { slug } });
  if (!page || !page.isPublished) {
    return { title: slug };
  }
  return buildStorefrontMetadata(locale, `/page/${slug}`, {
    title: page.seoTitle ?? page.title,
    description: page.seoDescription ?? undefined,
  });
}

export default async function StaticContentPage({ params }: Props) {
  const { slug } = await params;
  const page = await prisma.page.findUnique({ where: { slug } });
  if (!page || !page.isPublished) {
    notFound();
  }
  return (
    <main className="mx-auto max-w-3xl px-4 py-10 prose prose-neutral">
      <h1>{page.title}</h1>
      <div className="whitespace-pre-wrap text-base leading-relaxed text-gray-800">{page.body}</div>
    </main>
  );
}
