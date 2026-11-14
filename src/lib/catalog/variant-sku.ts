/** Default SKU pattern: `{slug}-{n}` (1-based index). */
export function defaultVariantSku(productSlug: string, index: number): string {
  const base = productSlug.trim() || "item";
  return `${base}-${index + 1}`;
}

export function variantRowValid(sku: string, price: number): boolean {
  return sku.trim().length > 0 && price > 0;
}