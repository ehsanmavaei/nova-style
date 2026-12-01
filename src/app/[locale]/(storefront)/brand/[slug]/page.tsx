import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProductCard } from "@/components/storefront/product-card";
import { NovaBreadcrumb } from "@/components/storefront/nova/nova-breadcrumb";
import { novaStorefrontMain } from "@/components/storefront/nova/nova-surface";
import { bindRequestI18nFromParam } from "@/lib/i18n/locale-param";
import { buildStorefrontPageMetadata } from "@/lib/seo/storefront-page-metadata";
import { t } from "@/lib/i18n";
import { listBrandProducts } from "@/server/storefront/catalog-listing";
import { brandHrefLanguages } from "@/server/seo/entity-hreflang";
import { prisma } from "@/server/db/prisma";

type Props = { params: Promise<{ locale: string; slug: string }> };

import type { ShopLocale } from "@/i18n/config";

async function resolveBrandId(slug: string, locale: ShopLocale) {
  const byLocale = await prisma.brandTranslation.findFirst({
    where: { locale, slug, brand: { deletedAt: null, isActive: true } },
    select: { brandId: true },
  });
  if (byLocale) return byLocale.brandId;
  const byShared = await prisma.brand.findFirst({
    where: { slug, deletedAt: null, isActive: true },
    select: { id: true },
  });
  return byShared?.id ?? null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale: raw, slug } = await params;
  const locale = bindRequestI18nFromParam(raw);
  const data = await listBrandProducts(slug, {}, locale);
  const brandId = await resolveBrandId(slug, locale);
  return buildStorefrontPageMetadata(locale, `/brand/${data?.brand.slug ?? slug}`, {
    title: data ? `${data.brand.name} | ${t("store.meta.brand")}` : slug,
    hreflangLanguages: brandId ? await brandHrefLanguages(brandId) : undefined,
  });
}

export default async function BrandPage({ params }: Props) {
  const { locale: raw, slug } = await params;
  const locale = bindRequestI18nFromParam(raw);
  const data = await listBrandProducts(slug, {}, locale);
  if (!data) {
    notFound();
  }
  return (
    <main className={`${novaStorefrontMain} overflow-x-hidden space-y-4`}>
      <NovaBreadcrumb items={[{ label: t("store.bottom.home"), href: "/" }, { label: data.brand.name }]} />
      <h1 className="text-xl font-bold text-gray-900 md:text-2xl">{data.brand.name}</h1>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {data.products.map((p) => (
          <ProductCard key={p.id} product={{ ...p, images: p.images, variants: p.variants }} />
        ))}
      </div>
    </main>
  );
}
