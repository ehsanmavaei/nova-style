import { NovaProductCard, type NovaCarouselProduct } from "@/components/storefront/nova/nova-product-card";

type Props = {
  product: NovaCarouselProduct;
  showDiscountBadge?: boolean;
};

export function ProductCard({ product, showDiscountBadge }: Props) {
  return <NovaProductCard product={product} showDiscountBadge={showDiscountBadge} />;
}
