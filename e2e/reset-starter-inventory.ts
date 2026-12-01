/**
 * Restores starter-catalog variant availability for long e2e runs
 * (releases reservations, drops pending unpaid orders that hold stock).
 */
import "dotenv/config";
import { OrderStatus } from "@prisma/client";
import { prisma } from "../src/server/db/prisma";
import { STARTER_DISCOUNT_CODE, STARTER_PRODUCT_SLUGS } from "../prisma/starter-catalog-slugs";

async function main() {
  const products = await prisma.product.findMany({
    where: { slug: { in: [...STARTER_PRODUCT_SLUGS] }, deletedAt: null },
    select: { id: true, variants: { select: { id: true } } },
  });
  const variantIds = products.flatMap((p) => p.variants.map((v) => v.id));
  if (!variantIds.length) return;

  await prisma.stockReservation.deleteMany({ where: { variantId: { in: variantIds } } });
  await prisma.$executeRaw`
    UPDATE "ProductVariant"
    SET "onHand" = GREATEST("onHand", 12), "reserved" = 0
    WHERE id = ANY(${variantIds}::uuid[])`;

  const staleOrders = await prisma.order.findMany({
    where: {
      status: OrderStatus.PENDING_PAYMENT,
      items: { some: { variantId: { in: variantIds } } },
    },
    select: { id: true },
    take: 500,
  });
  if (staleOrders.length) {
    const ids = staleOrders.map((o) => o.id);
    await prisma.orderItem.deleteMany({ where: { orderId: { in: ids } } });
    await prisma.order.deleteMany({ where: { id: { in: ids } } });
  }

  await prisma.discount.updateMany({
    where: { code: STARTER_DISCOUNT_CODE },
    data: { isActive: true, usedCount: 0 },
  });
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());