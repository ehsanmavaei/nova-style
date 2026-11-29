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

export const OPTIONAL_EN_CSV_HEADERS = [
  "name_en",
  "short_description_en",
  "description_en",
  "product_slug_en",
] as const;

export type RequiredCsvHeader = (typeof REQUIRED_CSV_HEADERS)[number];

export function isOptionColumn(header: string): boolean {
  return header.startsWith("option_") && header.length > "option_".length;
}

export function optionAttributeSlug(header: string): string {
  return header.slice("option_".length);
}
