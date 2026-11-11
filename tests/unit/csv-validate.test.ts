import { ProductStatus } from "@prisma/client";
import { describe, expect, it } from "vitest";
import { REQUIRED_CSV_HEADERS } from "@/server/catalog/csv/constants";
import { parseCsvContent } from "@/server/catalog/csv/parse";
import { validateCsvImport, type CsvValidationContext } from "@/server/catalog/csv/validate";

function ctx(overrides?: Partial<CsvValidationContext>): CsvValidationContext {
  return {
    categorySlugs: new Set(["apparel"]),
    brandSlugs: new Set(["acme"]),
    attributeSlugs: new Set(["color"]),
    attributeValueSlugs: new Map([["color", new Set(["red"])]]),
    existingSkus: new Set(),
    zipFileNames: null,
    ...overrides,
  };
}

function headerLine(extra = ""): string {
  return [...REQUIRED_CSV_HEADERS, extra].filter(Boolean).join(",");
}

describe("csv import validation", () => {
  it("accepts valid rows", () => {
    const csv = `${headerLine("option_color")}
shirt,پیراهن,apparel,acme,DRAFT,,,SKU-1,100000,,,,0,,red
shirt,پیراهن,apparel,acme,DRAFT,,,SKU-2,120000,,,,0,,red`;
    const parsed = parseCsvContent(csv);
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) {
      return;
    }
    const result = validateCsvImport(parsed.headers, parsed.rows, ctx());
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.groups).toHaveLength(1);
      expect(result.groups[0]?.variants).toHaveLength(2);
      expect(result.groups[0]?.productStatus).toBe(ProductStatus.DRAFT);
    }
  });

  it("rejects unknown category with line number", () => {
    const csv = `${headerLine()}
x,نام,bad-cat,,DRAFT,,,SKU-9,1000,,,,0,`;
    const parsed = parseCsvContent(csv);
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) {
      return;
    }
    const result = validateCsvImport(parsed.headers, parsed.rows, ctx());
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.some((e) => e.code === "unknown_category" && e.line === 2)).toBe(true);
    }
  });

  it("rejects duplicate sku in file", () => {
    const csv = `${headerLine()}
p,نام,apparel,,DRAFT,,,DUPE,1000,,,,0,
p,نام,apparel,,DRAFT,,,DUPE,2000,,,,0,`;
    const parsed = parseCsvContent(csv);
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) {
      return;
    }
    const result = validateCsvImport(parsed.headers, parsed.rows, ctx());
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.some((e) => e.code === "duplicate_sku_in_file")).toBe(true);
    }
  });

  it("rejects blocked image URL hosts", () => {
    const csv = `${headerLine()}
p,نام,apparel,,DRAFT,,,SKU-4,1000,,,,0,http://127.0.0.1/a.png`;
    const parsed = parseCsvContent(csv);
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) {
      return;
    }
    const result = validateCsvImport(parsed.headers, parsed.rows, ctx());
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.some((e) => e.code === "blocked_image_url_host")).toBe(true);
    }
  });

  it("rejects invalid attribute value", () => {
    const csv = `${headerLine("option_color")}
p,نام,apparel,,DRAFT,,,SKU-3,1000,,,,0,,green`;
    const parsed = parseCsvContent(csv);
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) {
      return;
    }
    const result = validateCsvImport(parsed.headers, parsed.rows, ctx());
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.some((e) => e.code === "unknown_attribute_value")).toBe(true);
    }
  });
});
