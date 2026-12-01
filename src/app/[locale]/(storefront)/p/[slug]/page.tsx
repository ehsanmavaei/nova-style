import type { Metadata } from "next";
import { Link } from "@/i18n/navigation";
import { notFound } from "next/navigation";
import { JsonLd } from "@/components/storefront/json-ld";
import { ProductGallery } from "@/components/storefront/product-gallery";
import { ProductBuyPanel, type BuyPanelVariant } from "@/components/storefront/product-buy-panel";
import { ProductPageTabs } from "@/components/storefront/product-page-tabs";
import { NovaBreadcrumb } from "@/components/storefront/nova/nova-breadcrumb";
import { novaStorefrontMain } from "@/components/storefront/nova/nova-surface";
import { WishlistToggle } from "@/components/storefront/wishlist-toggle";
import { BackInStockForm } from "@/components/storefront/back-in-stock-form";
import { effectiveUnitPriceToman } from "@/lib/catalog/sale-price";
import { availableToSell } from "@/lib/inventory/availability";
import { bindRequestI18nFromParam } from "@/lib/i18n/locale-param";
import { breadcrumbJsonLd, productJsonLd } from "@/lib/seo/json-ld";
import { buildStorefrontPageMetadata } from "@/lib/seo/storefront-page-metadata";
import { mediaUrlFromKey } from "@/lib/media";
import { t } from "@/lib/i18n";
import { productHrefLanguages } from "@/server/seo/entity-hreflang";
import { resolvePublishedProductIdBySlug } from "@/server/content/resolve-product-slug";
import { NovaProductCarousel } from "@/components/storefront/nova/product-carousel";
import { maybeRedirectSlug } from "@/server/storefront/slug-redirect-page";
import { NovaSectionHeading, NovaTitleIcon } from "@/components/storefront/nova/section-heading";
import { listProductsInCategory } from "@/server/storefront/catalog-listing";
import { loadStoreProduct } from "@/server/storefront/product-page";

type Props = {
  params: Promise<{ locale: string; slug: string }>;
  searchParams: Promise<{ v?: string }>;
};

export const revalidate = 300;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale: raw, slug } = await params;
  const locale = bindRequestI18nFromParam(raw);
  const product = await loadStoreProduct(slug, locale);
  if (!product) {
    return { title: t("pages.notFound.title") };
  }
  const resolved = await resolvePublishedProductIdBySlug(slug, locale);
  const hreflangLanguages = resolved ? await productHrefLanguages(resolved.productId) : undefined;
  const hero = product.images[0];
  const ogImageUrl = hero?.keyLg ? mediaUrlFromKey(hero.keyLg) : undefined;
  return buildStorefrontPageMetadata(locale, `/p/${product.slug}`, {
    title: product.seoTitle ?? product.name,
    description: product.seoDescription ?? product.shortDescription ?? undefined,
    hreflangLanguages,
    ogImageUrl,
  });
}

export default async function ProductPage({ params, searchParams }: Props) {
  const { locale: raw, slug } = await params;
  const locale = bindRequestI18nFromParam(raw);
  const sp = await searchParams;
  const product = await loadStoreProduct(slug, locale);
  if (!product) {
    await maybeRedirectSlug(`/p/${slug}`, locale);
    notFound();
  }
  const now = new Date();
  const selected =
    product.variants.find((v) => v.sku === sp.v) ?? product.variants[0];
  if (!selected) {
    notFound();
  }

  const related =
    product.primaryCategory != null
      ? (
          await listProductsInCategory(product.primaryCategory.slug, { page: 1, pageSize: 8, sort: "new" }, locale)
        )?.products.filter((p) => p.id !== product.id).slice(0, 8) ?? []
      : [];

  const panelVariants: BuyPanelVariant[] = product.variants.map((v) => {
    const unitPrice = effectiveUnitPriceToman(v, now);
    const labels = v.values.map((vv) => vv.attributeValue.value);
    return {
      id: v.id,
      sku: v.sku,
      label: labels.join(" / ") || v.sku,
      unitPrice,
      listPrice: v.price,
      onSale: unitPrice < v.price,
      available: availableToSell(v.onHand, v.reserved),
      allowBackorder: product.allowBackorder,
    };
  });

  const crumbs = breadcrumbJsonLd(locale, [
    { name: t("store.bottom.home"), href: "/" },
    ...(product.primaryCategory
      ? [{ name: product.primaryCategory.name, href: `/c/${product.primaryCategory.slug}` }]
      : []),
    { name: product.name },
  ]);
  const hero = product.images[0];
  const productLd = productJsonLd({
    locale,
    name: product.name,
    description: product.description ?? product.shortDescription,
    slug: product.slug,
    imageUrl: hero?.keyLg ? mediaUrlFromKey(hero.keyLg) : undefined,
    unitPriceToman: effectiveUnitPriceToman(selected, now),
    inStock: availableToSell(selected.onHand, selected.reserved) > 0 || product.allowBackorder,
  });

  return (
    <main className={`${novaStorefrontMain} overflow-x-hidden pb-28`}>
      <JsonLd data={crumbs} />
      <JsonLd data={productLd} />
      <NovaBreadcrumb
        items={[
          { label: t("store.bottom.home"), href: "/" },
          ...(product.primaryCategory
            ? [{ label: product.primaryCategory.name, href: `/c/${product.primaryCategory.slug}` }]
            : []),
          { label: product.name },
        ]}
      />
      <div className="grid gap-8 md:grid-cols-2">
        <ProductGallery
          productName={product.name}
          slides={product.images.map((img) => ({
            keyThumb: img.keyThumb,
            keyLg: img.keyLg,
            alt: img.alt || product.name,
          }))}
        />
        <div className="space-y-4">
          <h1 className="text-2xl font-bold text-gray-900">{product.name}</h1>
          {product.brand && (
            <Link href={`/brand/${product.brand.slug}`} className="text-sm text-[var(--color-primary)]">
              {product.brand.name}
            </Link>
          )}
          <ProductBuyPanel
            productSlug={product.slug}
            productName={product.name}
            variants={panelVariants}
            initialSku={selected.sku}
            lowStockShowBelow={product.lowStockThreshold > 0 ? product.lowStockThreshold : 5}
          />
          <WishlistToggle variantId={selected.id} />
          {selected.onHand <= 0 && !product.allowBackorder && (
            <BackInStockForm variantId={selected.id} />
          )}
        </div>
      </div>
      <ProductPageTabs
        productSlug={product.slug}
        description={product.description ?? product.shortDescription}
        specs={product.variants[0]?.values.map((vv) => ({
          label: vv.attributeValue.attribute.name,
          value: vv.attributeValue.value,
        }))}
      />
      {related.length > 0 ? (
        <section className="mt-10 space-y-5">
          <NovaSectionHeading title={t("store.sections.relatedProducts")} icon={<NovaTitleIcon />} />
          <NovaProductCarousel
            products={related.map((p) => ({ ...p, images: p.images, variants: p.variants }))}
          />
        </section>
      ) : null}
    </main>
  );
}
