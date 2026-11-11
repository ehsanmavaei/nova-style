import { prisma } from "@/server/db/prisma";
import { sendSmsTemplate } from "@/server/sms/send-template";

export async function notifyBackInStockSubs(variantId: string, oldOnHand: number, newOnHand: number) {
  if (newOnHand <= 0 || oldOnHand > 0) return { notified: 0 };
  const variant = await prisma.productVariant.findUnique({
    where: { id: variantId },
    include: { product: { select: { name: true } } },
  });
  if (!variant) return { notified: 0 };
  const subs = await prisma.backInStockSubscription.findMany({
    where: { variantId, notifiedAt: null },
    take: 100,
  });
  let notified = 0;
  for (const sub of subs) {
    await sendSmsTemplate(sub.phone, "BACK_IN_STOCK", {
      product: variant.product.name,
      sku: variant.sku,
    });
    await prisma.backInStockSubscription.update({
      where: { id: sub.id },
      data: { notifiedAt: new Date() },
    });
    notified += 1;
  }
  return { notified };
}
