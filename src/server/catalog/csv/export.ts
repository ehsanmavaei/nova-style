import type { Product, ProductTranslation, ProductVariant } from "@prisma/client";
import type { LocaleMode } from "@/lib/i18n/locale-mode";
import { prisma } from "@/server/db/prisma";
import { getLocaleMode } from "@/server/settings/locale-mode";
import { catalogCsvHeaders } from "./constants";

function escapeCsv(value: string): string {
  if (/[",\n\r]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

type ProductWithRelations = Product & {
  brand: { slug: string } | null;
  primaryCategory: { slug: string };
  images: { keyLg: string }[];
  translations: ProductTranslation[];
};

function productContentCells(
  mode: LocaleMode,
  p: ProductWithRelations,
  en: ProductTranslation | undefined,
): string[] {
  if (mode === "EN_ONLY") {
    return [
      escapeCsv(en?.slug?.trim() ? en.slug : p.slug),
      escapeCsv(en?.name?.trim() ? en.name : p.name),
      escapeCsv(p.primaryCategory.slug),
      escapeCsv(p.brand?.slug ?? ""),
      escapeCsv(p.status),
      escapeCsv((en?.shortDescription?.trim() ? en.shortDescription : p.shortDescription) ?? ""),
      escapeCsv((en?.description?.trim() ? en.description : p.description) ?? ""),
    ];
  }
  return [
    escapeCsv(p.slug),
    escapeCsv(p.name),
    escapeCsv(p.primaryCategory.slug),
    escapeCsv(p.brand?.slug ?? ""),
    escapeCsv(p.status),
    escapeCsv(p.shortDescription ?? ""),
    escapeCsv(p.description ?? ""),
  ];
}

function variantCells(v: ProductVariant, images: string): string[] {
  return [
    escapeCsv(v.sku),
    String(v.price),
    v.salePrice != null ? String(v.salePrice) : "",
    v.saleStartsAt?.toISOString() ?? "",
    v.saleEndsAt?.toISOString() ?? "",
    String(v.onHand),
    escapeCsv(images),
  ];
}

function enTranslationCells(en: ProductTranslation | undefined): string[] {
  return [
    escapeCsv(en?.name ?? ""),
    escapeCsv(en?.shortDescription ?? ""),
    escapeCsv(en?.description ?? ""),
    escapeCsv(en?.slug ?? ""),
  ];
}

async function buildProductsCsvForMode(
  mode: LocaleMode,
  extraProductWhere: Record<string, unknown> = {},
): Promise<string> {
  const attributes = await prisma.attribute.findMany({
    orderBy: { sortOrder: "asc" },
    select: { slug: true },
  });
  const optionHeaders = attributes.map((a) => `option_${a.slug}`);
  const headers = catalogCsvHeaders(mode, optionHeaders);

  const variants = await prisma.productVariant.findMany({
    where: {
      deletedAt: null,
      product: { deletedAt: null, ...extraProductWhere },
    },
    orderBy: [{ product: { slug: "asc" } }, { sortOrder: "asc" }],
    include: {
      product: {
        include: {
          brand: true,
          primaryCategory: true,
          images: { orderBy: { sortOrder: "asc" } },
          translations: { where: { locale: "en" }, take: 1 },
        },
      },
      values: { include: { attributeValue: { include: { attribute: true } } } },
    },
  });

  const lines: string[] = [headers.join(",")];
  const includeEnColumns = mode === "BOTH";

  for (const v of variants) {
    const p = v.product;
    const en = p.translations[0];
    const images = p.images.map((i) => i.keyLg).join(";");
    const optionCells = attributes.map((attr) => {
      const link = v.values.find((vv) => vv.attributeValue.attribute.slug === attr.slug);
      return escapeCsv(link?.attributeValue.slug ?? "");
    });
    const row = [
      ...productContentCells(mode, p, en),
      ...variantCells(v, images),
      ...(includeEnColumns ? enTranslationCells(en) : []),
      ...optionCells,
    ];
    lines.push(row.join(","));
  }

  return `${lines.join("\n")}\n`;
}

export async function buildProductsCsv(): Promise<string> {
  const mode = await getLocaleMode();
  return buildProductsCsvForMode(mode);
}

export async function buildProductsMissingEnCsv(): Promise<string> {
  return buildProductsCsvForMode("BOTH", { translations: { none: { locale: "en" } } });
}