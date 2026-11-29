import { ProductStatus } from "@prisma/client";
import { validateRemoteImageUrl } from "@/lib/catalog/image-url";
import {
  isOptionColumn,
  optionAttributeSlug,
  REQUIRED_CSV_HEADERS,
} from "./constants";
import type { CsvRow } from "./parse";

export type CsvValidationContext = {
  categorySlugs: Set<string>;
  brandSlugs: Set<string>;
  attributeSlugs: Set<string>;
  attributeValueSlugs: Map<string, Set<string>>;
  existingSkus: Set<string>;
  zipFileNames: Set<string> | null;
};

export type CsvLineError = { line: number; code: string; detail?: string };

export type ParsedProductGroup = {
  productSlug: string;
  productName: string;
  categorySlug: string;
  brandSlug: string;
  productStatus: ProductStatus;
  shortDescription: string;
  description: string;
  nameEn?: string;
  shortDescriptionEn?: string;
  descriptionEn?: string;
  slugEn?: string;
  variants: {
    line: number;
    sku: string;
    price: number;
    salePrice: number | null;
    saleStartsAt: Date | null;
    saleEndsAt: Date | null;
    onHand: number;
    options: Record<string, string>;
    images: string[];
  }[];
};

const STATUS_SET = new Set<string>(Object.values(ProductStatus));

function parseIntField(
  value: string,
  field: string,
  line: number,
  errors: CsvLineError[],
  required = true,
): number | null {
  if (value === "") {
    if (required) {
      errors.push({ line, code: "required_field", detail: field });
    }
    return null;
  }
  if (!/^-?\d+$/.test(value)) {
    errors.push({ line, code: "invalid_integer", detail: field });
    return null;
  }
  const n = Number.parseInt(value, 10);
  return n;
}

function parseOptionalDate(value: string, line: number, field: string, errors: CsvLineError[]): Date | null {
  if (value === "") {
    return null;
  }
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) {
    errors.push({ line, code: "invalid_date", detail: field });
    return null;
  }
  return d;
}

function parseImages(value: string): string[] {
  if (!value) {
    return [];
  }
  return value
    .split(";")
    .map((s) => s.trim())
    .filter(Boolean);
}

export function validateCsvImport(
  headers: string[],
  rows: CsvRow[],
  ctx: CsvValidationContext,
): { ok: true; groups: ParsedProductGroup[] } | { ok: false; errors: CsvLineError[] } {
  const errors: CsvLineError[] = [];
  for (const required of REQUIRED_CSV_HEADERS) {
    if (!headers.includes(required)) {
      errors.push({ line: 1, code: "missing_header", detail: required });
    }
  }
  if (errors.length > 0) {
    return { ok: false, errors };
  }

  const skuInFile = new Set<string>();
  const groups = new Map<string, ParsedProductGroup>();

  for (const row of rows) {
    const { line, cells } = row;
    const productSlug = cells.product_slug;
    const productName = cells.product_name;
    const categorySlug = cells.category_slug;
    const brandSlug = cells.brand_slug;
    const productStatusRaw = cells.product_status || "DRAFT";
    if (!productSlug || !productName || !categorySlug) {
      if (!productSlug) {
        errors.push({ line, code: "required_field", detail: "product_slug" });
      }
      if (!productName) {
        errors.push({ line, code: "required_field", detail: "product_name" });
      }
      if (!categorySlug) {
        errors.push({ line, code: "required_field", detail: "category_slug" });
      }
      continue;
    }
    if (!ctx.categorySlugs.has(categorySlug)) {
      errors.push({ line, code: "unknown_category", detail: categorySlug });
    }
    if (brandSlug && !ctx.brandSlugs.has(brandSlug)) {
      errors.push({ line, code: "unknown_brand", detail: brandSlug });
    }
    if (!STATUS_SET.has(productStatusRaw)) {
      errors.push({ line, code: "invalid_status", detail: productStatusRaw });
    }

    const price = parseIntField(cells.price, "price", line, errors);
    const onHand = parseIntField(cells.on_hand ?? "0", "on_hand", line, errors, false) ?? 0;
    const sku = cells.variant_sku;
    if (!sku) {
      errors.push({ line, code: "required_field", detail: "variant_sku" });
    } else if (skuInFile.has(sku)) {
      errors.push({ line, code: "duplicate_sku_in_file", detail: sku });
    } else if (ctx.existingSkus.has(sku)) {
      errors.push({ line, code: "duplicate_sku_in_db", detail: sku });
    } else {
      skuInFile.add(sku);
    }

    let salePrice: number | null = null;
    if (cells.sale_price) {
      const sp = parseIntField(cells.sale_price, "sale_price", line, errors);
      salePrice = sp;
    }
    const saleStartsAt = parseOptionalDate(cells.sale_starts_at, line, "sale_starts_at", errors);
    const saleEndsAt = parseOptionalDate(cells.sale_ends_at, line, "sale_ends_at", errors);
    if (saleStartsAt && saleEndsAt && saleStartsAt > saleEndsAt) {
      errors.push({ line, code: "invalid_sale_window" });
    }

    const options: Record<string, string> = {};
    for (const h of headers) {
      if (!isOptionColumn(h)) {
        continue;
      }
      const attrSlug = optionAttributeSlug(h);
      const val = cells[h];
      if (!val) {
        continue;
      }
      if (!ctx.attributeSlugs.has(attrSlug)) {
        errors.push({ line, code: "unknown_attribute", detail: attrSlug });
        continue;
      }
      const allowed = ctx.attributeValueSlugs.get(attrSlug);
      if (!allowed?.has(val)) {
        errors.push({ line, code: "unknown_attribute_value", detail: `${attrSlug}:${val}` });
      }
      options[attrSlug] = val;
    }

    const images = parseImages(cells.images);
    for (const img of images) {
      if (img.startsWith("http://") || img.startsWith("https://")) {
        const urlCheck = validateRemoteImageUrl(img);
        if (!urlCheck.ok) {
          errors.push({ line, code: urlCheck.code, detail: img });
        }
        continue;
      }
      if (ctx.zipFileNames && !ctx.zipFileNames.has(img)) {
        errors.push({ line, code: "missing_zip_image", detail: img });
      }
      if (!ctx.zipFileNames && img) {
        errors.push({ line, code: "image_ref_without_zip", detail: img });
      }
    }

    if (!sku || price === null || onHand === null) {
      continue;
    }
    if (price < 0 || onHand < 0) {
      errors.push({ line, code: "negative_number" });
    }

    const variant = {
      line,
      sku,
      price,
      salePrice,
      saleStartsAt,
      saleEndsAt,
      onHand,
      options,
      images,
    };

    let group = groups.get(productSlug);
    if (!group) {
      group = {
        productSlug,
        productName,
        categorySlug,
        brandSlug: brandSlug ?? "",
        productStatus: productStatusRaw as ProductStatus,
        shortDescription: cells.short_description ?? "",
        description: cells.description ?? "",
        nameEn: cells.name_en?.trim() || undefined,
        shortDescriptionEn: cells.short_description_en?.trim() || undefined,
        descriptionEn: cells.description_en?.trim() || undefined,
        slugEn: cells.product_slug_en?.trim() || undefined,
        variants: [],
      };
      groups.set(productSlug, group);
    } else {
      if (group.productName !== productName) {
        errors.push({ line, code: "product_name_mismatch", detail: productSlug });
      }
      if (group.categorySlug !== categorySlug) {
        errors.push({ line, code: "product_category_mismatch", detail: productSlug });
      }
      if (group.brandSlug !== (brandSlug ?? "")) {
        errors.push({ line, code: "product_brand_mismatch", detail: productSlug });
      }
    }
    group.variants.push(variant);
  }

  if (errors.length > 0) {
    return { ok: false, errors };
  }
  if (groups.size === 0) {
    return { ok: false, errors: [{ line: 1, code: "no_data_rows" }] };
  }
  return { ok: true, groups: [...groups.values()] };
}
