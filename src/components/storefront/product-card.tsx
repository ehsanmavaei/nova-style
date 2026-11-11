import type { Product, ProductImage, ProductVariant } from "@prisma/client";
import { NovaProductCard } from "@/components/storefront/nova/nova-product-card";

type Props = {
  product: Product & {
    variants: ProductVariant[];
    images: ProductImage[];
  };
  showDiscountBadge?: boolean;
};

export function ProductCard({ product, showDiscountBadge }: Props) {
  return <NovaProductCard product={product} showDiscountBadge={showDiscountBadge} />;
}
