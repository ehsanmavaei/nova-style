import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProductCard } from "@/components/storefront/product-card";
import { NovaBreadcrumb } from "@/components/storefront/nova/nova-breadcrumb";
import { novaStorefrontMain } from "@/components/storefront/nova/nova-surface";
import { t } from "@/lib/i18n";
import { listBrandProducts } from "@/server/storefront/catalog-listing";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  return { title: `${slug} | ${t("store.meta.brand")}` };
}

export default async function BrandPage({ params }: Props) {
  const { slug } = await params;
  const data = await listBrandProducts(slug, {});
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
