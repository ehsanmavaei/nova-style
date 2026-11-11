import { availableToSell, isLowStock } from "@/lib/inventory/availability";
import { prisma } from "@/server/db/prisma";
import { getSmsProvider } from "@/server/sms/factory";

export type LowStockScanResult = { notified: number; examined: number; rearmed: number };

export async function runLowStockScan(): Promise<LowStockScanResult> {
  const settings = await prisma.storeSettings.findUnique({ where: { id: 1 } });
  if (!settings?.lowStockNotify || !settings.ownerPhone) {
    return { notified: 0, examined: 0, rearmed: 0 };
  }

  const variants = await prisma.productVariant.findMany({
    where: { deletedAt: null, isActive: true, product: { deletedAt: null } },
    include: {
      product: { select: { name: true, lowStockThreshold: true, slug: true } },
    },
  });

  const sms = getSmsProvider();
  let notified = 0;
  let rearmed = 0;
  for (const v of variants) {
    const available = availableToSell(v.onHand, v.reserved);
    const low = isLowStock(available, v.product.lowStockThreshold);
    if (!low) {
      if (v.lowStockAlertActive) {
        await prisma.productVariant.update({
          where: { id: v.id },
          data: { lowStockAlertActive: false },
        });
        rearmed += 1;
      }
      continue;
    }
    if (v.lowStockAlertActive) {
      continue;
    }
    const body = `موجودی کم: ${v.product.name} (${v.sku}) — ${available} عدد`;
    await sms.sendText(settings.ownerPhone, body);
    await prisma.productVariant.update({
      where: { id: v.id },
      data: { lowStockAlertActive: true },
    });
    notified += 1;
  }
  return { notified, examined: variants.length, rearmed };
}
