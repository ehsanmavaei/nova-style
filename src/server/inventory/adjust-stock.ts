import { StockLogReason } from "@prisma/client";
import { prisma } from "@/server/db/prisma";
import { logActivity } from "@/server/activity/write";

export type AdjustStockInput = {
  variantId: string;
  newOnHand: number;
  reason: StockLogReason;
  note: string;
  staffId: string;
};

export async function adjustVariantStock(input: AdjustStockInput) {
  if (input.newOnHand < 0) {
    throw new Error("negative_on_hand");
  }
  const needsNote =
    input.reason === StockLogReason.MANUAL ||
    input.reason === StockLogReason.RESTOCK ||
    input.reason === StockLogReason.DAMAGE;
  if (needsNote && input.note.trim().length < 2) {
    throw new Error("note_required");
  }

  const result = await prisma.$transaction(async (tx) => {
    const rows = await tx.$queryRaw<
      { id: string; onHand: number; reserved: number; productId: string }[]
    >`
      SELECT id, "onHand", reserved, "productId"
      FROM "ProductVariant"
      WHERE id = ${input.variantId}::uuid AND "deletedAt" IS NULL
      FOR UPDATE
    `;
    const variant = rows[0];
    if (!variant) {
      throw new Error("variant_not_found");
    }
    const updated = await tx.productVariant.update({
      where: { id: variant.id },
      data: { onHand: input.newOnHand },
    });
    await tx.stockLog.create({
      data: {
        variantId: variant.id,
        oldOnHand: variant.onHand,
        newOnHand: input.newOnHand,
        oldReserved: variant.reserved,
        newReserved: variant.reserved,
        reason: input.reason,
        note: input.note.trim(),
        staffId: input.staffId,
      },
    });
    return { updated, oldOnHand: variant.onHand };
  });

  await logActivity({
    staffId: input.staffId,
    action: "adjust_stock",
    entityType: "product_variant",
    entityId: input.variantId,
    diff: {
      oldOnHand: result.oldOnHand,
      newOnHand: input.newOnHand,
      reason: input.reason,
      note: input.note.trim(),
    },
  });
  return result.updated;
}
