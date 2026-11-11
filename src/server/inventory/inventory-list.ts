import { prisma } from "@/server/db/prisma";
import { availableToSell, isLowStock } from "@/lib/inventory/availability";
import type { StockFilter } from "@/lib/inventory/stock-filter";

export type { StockFilter };

export type InventoryRow = {
  variantId: string;
  sku: string;
  productId: string;
  productName: string;
  productSlug: string;
  onHand: number;
  reserved: number;
  available: number;
  lowStockThreshold: number;
  isLow: boolean;
  allowBackorder: boolean;
};

export async function fetchInventoryRows(opts: {
  q?: string;
  stock?: StockFilter;
  limit?: number;
}): Promise<InventoryRow[]> {
  const q = opts.q?.trim();
  const stock = opts.stock ?? "all";
  const variants = await prisma.productVariant.findMany({
    where: {
      deletedAt: null,
      ...(q
        ? {
            OR: [
              { sku: { contains: q, mode: "insensitive" } },
              { product: { name: { contains: q, mode: "insensitive" } } },
            ],
          }
        : {}),
      product: { deletedAt: null },
    },
    orderBy: [{ product: { name: "asc" } }, { sortOrder: "asc" }],
    include: {
      product: {
        select: {
          id: true,
          name: true,
          slug: true,
          lowStockThreshold: true,
          allowBackorder: true,
        },
      },
    },
    take: opts.limit ?? 500,
  });

  return variants
    .map((v) => {
      const available = availableToSell(v.onHand, v.reserved);
      const row: InventoryRow = {
        variantId: v.id,
        sku: v.sku,
        productId: v.product.id,
        productName: v.product.name,
        productSlug: v.product.slug,
        onHand: v.onHand,
        reserved: v.reserved,
        available,
        lowStockThreshold: v.product.lowStockThreshold,
        isLow: isLowStock(available, v.product.lowStockThreshold),
        allowBackorder: v.product.allowBackorder,
      };
      return row;
    })
    .filter((row) => {
      if (stock === "low") return row.isLow;
      if (stock === "out") return row.available <= 0;
      if (stock === "in") return row.available > 0;
      return true;
    });
}

export function inventoryRowsToCsv(rows: InventoryRow[]): string {
  const header = ["sku", "product", "on_hand", "reserved", "available", "threshold", "backorder"];
  const lines = rows.map((r) =>
    [
      r.sku,
      r.productName.replace(/"/g, '""'),
      String(r.onHand),
      String(r.reserved),
      String(r.available),
      String(r.lowStockThreshold),
      r.allowBackorder ? "1" : "0",
    ]
      .map((c) => (c.includes(",") || c.includes('"') ? `"${c}"` : c))
      .join(","),
  );
  return [header.join(","), ...lines].join("\n");
}
