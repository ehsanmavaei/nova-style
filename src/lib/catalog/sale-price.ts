export type VariantPricing = {
  price: number;
  salePrice: number | null;
  saleStartsAt: Date | null;
  saleEndsAt: Date | null;
};

export function isSalePriceActive(variant: VariantPricing, at: Date): boolean {
  if (variant.salePrice == null || variant.salePrice < 0) {
    return false;
  }
  if (variant.salePrice >= variant.price) {
    return false;
  }
  const start = variant.saleStartsAt;
  const end = variant.saleEndsAt;
  if (start && at < start) {
    return false;
  }
  if (end && at > end) {
    return false;
  }
  return true;
}

export function effectiveUnitPriceToman(variant: VariantPricing, at: Date = new Date()): number {
  if (isSalePriceActive(variant, at)) {
    return variant.salePrice as number;
  }
  return variant.price;
}
