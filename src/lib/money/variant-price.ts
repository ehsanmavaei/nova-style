export function variantUnitPrice(price: number, salePrice: number | null | undefined): number {
  if (salePrice != null && salePrice >= 0 && salePrice < price) {
    return salePrice;
  }
  return price;
}
