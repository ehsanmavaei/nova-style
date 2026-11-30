import { prisma } from "@/server/db/prisma";
import { OPTIONAL_EN_CSV_HEADERS, REQUIRED_CSV_HEADERS } from "./constants";

function escapeCsv(value: string): string {
  if (/[",\n\r]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

export async function buildProductsCsv(): Promise<string> {
  const attributes = await prisma.attribute.findMany({
    orderBy: { sortOrder: "asc" },
    select: { slug: true },
  });
  const optionHeaders = attributes.map((a) => `option_${a.slug}`);
  const headers = [...REQUIRED_CSV_HEADERS, ...OPTIONAL_EN_CSV_HEADERS, ...optionHeaders];

  const variants = await prisma.productVariant.findMany({
    where: { deletedAt: null, product: { deletedAt: null } },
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

  for (const v of variants) {
    const p = v.product;
    const en = p.translations[0];
    const images = p.images.map((i) => i.keyLg).join(";");
    const optionCells = attributes.map((attr) => {
      const link = v.values.find((vv) => vv.attributeValue.attribute.slug === attr.slug);
      return escapeCsv(link?.attributeValue.slug ?? "");
    });
    const row = [
      escapeCsv(p.slug),
      escapeCsv(p.name),
      escapeCsv(p.primaryCategory.slug),
      escapeCsv(p.brand?.slug ?? ""),
      escapeCsv(p.status),
      escapeCsv(p.shortDescription ?? ""),
      escapeCsv(p.description ?? ""),
      escapeCsv(en?.name ?? ""),
      escapeCsv(en?.shortDescription ?? ""),
      escapeCsv(en?.description ?? ""),
      escapeCsv(en?.slug ?? ""),
      escapeCsv(v.sku),
      String(v.price),
      v.salePrice != null ? String(v.salePrice) : "",
      v.saleStartsAt?.toISOString() ?? "",
      v.saleEndsAt?.toISOString() ?? "",
      String(v.onHand),
      escapeCsv(images),
      ...optionCells,
    ];
    lines.push(row.join(","));
  }

  return `${lines.join("\n")}\n`;
}

export async function buildProductsMissingEnCsv(): Promise<string> {
  const attributes = await prisma.attribute.findMany({
    orderBy: { sortOrder: "asc" },
    select: { slug: true },
  });
  const optionHeaders = attributes.map((a) => `option_${a.slug}`);
  const headers = [...REQUIRED_CSV_HEADERS, ...OPTIONAL_EN_CSV_HEADERS, ...optionHeaders];

  const variants = await prisma.productVariant.findMany({
    where: {
      deletedAt: null,
      product: { deletedAt: null, translations: { none: { locale: "en" } } },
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
  for (const v of variants) {
    const p = v.product;
    const en = p.translations[0];
    const images = p.images.map((i) => i.keyLg).join(";");
    const optionCells = attributes.map((attr) => {
      const link = v.values.find((vv) => vv.attributeValue.attribute.slug === attr.slug);
      return escapeCsv(link?.attributeValue.slug ?? "");
    });
    const row = [
      escapeCsv(p.slug),
      escapeCsv(p.name),
      escapeCsv(p.primaryCategory.slug),
      escapeCsv(p.brand?.slug ?? ""),
      escapeCsv(p.status),
      escapeCsv(p.shortDescription ?? ""),
      escapeCsv(p.description ?? ""),
      escapeCsv(en?.name ?? ""),
      escapeCsv(en?.shortDescription ?? ""),
      escapeCsv(en?.description ?? ""),
      escapeCsv(en?.slug ?? ""),
      escapeCsv(v.sku),
      String(v.price),
      v.salePrice != null ? String(v.salePrice) : "",
      v.saleStartsAt?.toISOString() ?? "",
      v.saleEndsAt?.toISOString() ?? "",
      String(v.onHand),
      escapeCsv(images),
      ...optionCells,
    ];
    lines.push(row.join(","));
  }
  return `${lines.join("\n")}\n`;
}
