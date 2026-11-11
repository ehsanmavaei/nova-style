import { StockLogReason } from "@prisma/client";
import { prisma } from "@/server/db/prisma";

export type ReserveStockInput = {
  variantId: string;
  quantity: number;
  note: string;
  staffId: string;
};

export async function reserveVariantStock(input: ReserveStockInput) {
  if (input.quantity <= 0) {
    throw new Error("invalid_quantity");
  }
  if (input.note.trim().length < 2) {
    throw new Error("note_required");
  }

  return prisma.$transaction(async (tx) => {
    const rows = await tx.$queryRaw<
      {
        id: string;
        onHand: number;
        reserved: number;
        allowBackorder: boolean;
      }[]
    >`
      SELECT v.id, v."onHand", v.reserved, p."allowBackorder" as "allowBackorder"
      FROM "ProductVariant" v
      JOIN "Product" p ON p.id = v."productId"
      WHERE v.id = ${input.variantId}::uuid AND v."deletedAt" IS NULL AND p."deletedAt" IS NULL
      FOR UPDATE OF v
    `;
    const row = rows[0];
    if (!row) {
      throw new Error("variant_not_found");
    }
    const newReserved = row.reserved + input.quantity;
    if (!row.allowBackorder && newReserved > row.onHand) {
      throw new Error("insufficient_stock");
    }

    const updated = await tx.productVariant.update({
      where: { id: row.id },
      data: { reserved: newReserved },
    });
    await tx.stockLog.create({
      data: {
        variantId: row.id,
        oldOnHand: row.onHand,
        newOnHand: row.onHand,
        oldReserved: row.reserved,
        newReserved,
        reason: StockLogReason.RESERVE,
        note: input.note.trim(),
        staffId: input.staffId,
      },
    });
    return updated;
  });
}
