import { Link } from "@/i18n/navigation";
import { StorefrontImage } from "@/components/storefront/storefront-image";
import type { Product, ProductImage, ProductVariant } from "@prisma/client";
import { formatToman } from "@/lib/money/format-price";
import { effectiveUnitPriceToman } from "@/lib/catalog/sale-price";
import { mediaUrlFromKey } from "@/lib/media";

type Props = {
  product: Product & { variants: ProductVariant[]; images: ProductImage[] };
};

export function ProductListRow({ product }: Props) {
  const variant = product.variants[0];
  const image = product.images[0];
  const unit = variant ? effectiveUnitPriceToman(variant, new Date()) : 0;
  return (
    <Link href={`/p/${product.slug}`} className="flex gap-3 rounded-[var(--radius)] border border-gray-100 bg-white p-3">
      <div className="relative h-24 w-24 shrink-0 bg-gray-50">
        {image ? (
          <StorefrontImage src={mediaUrlFromKey(image.keyThumb)} alt={product.name} fill className="object-cover" sizes="96px" />
        ) : null}
      </div>
      <div className="min-w-0 flex-1">
        <h3 className="font-medium text-gray-900">{product.name}</h3>
        <p className="mt-1 text-sm font-semibold">{formatToman(unit)}</p>
      </div>
    </Link>
  );
}
