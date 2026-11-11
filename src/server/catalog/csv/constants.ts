export const REQUIRED_CSV_HEADERS = [
  "product_slug",
  "product_name",
  "category_slug",
  "brand_slug",
  "product_status",
  "short_description",
  "description",
  "variant_sku",
  "price",
  "sale_price",
  "sale_starts_at",
  "sale_ends_at",
  "on_hand",
  "images",
] as const;

export type RequiredCsvHeader = (typeof REQUIRED_CSV_HEADERS)[number];

export function isOptionColumn(header: string): boolean {
  return header.startsWith("option_") && header.length > "option_".length;
}

export function optionAttributeSlug(header: string): string {
  return header.slice("option_".length);
}
