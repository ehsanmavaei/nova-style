import { availableToSell, isLowStock } from "@/lib/inventory/availability";
import { prisma } from "@/server/db/prisma";
import { formatQuantity } from "@/lib/i18n/format";
import { localizedProductName } from "@/server/content/checkout-snapshots";
import { getStoreNameForLocale } from "@/server/sms/build-vars";
import { resolveSmsLocaleForOwner } from "@/server/sms/resolve-locale";
import { sendSmsTemplate } from "@/server/sms/send-template";

export type LowStockScanResult = { notified: number; examined: number; rearmed: number };

export async function runLowStockScan(): Promise<LowStockScanResult> {
  const settings = await prisma.storeSettings.findUnique({ where: { id: 1 } });
  if (!settings?.lowStockNotify || !settings.ownerPhone) {
    return { notified: 0, examined: 0, rearmed: 0 };
  }

  const variants = await prisma.productVariant.findMany({
    where: { deletedAt: null, isActive: true, product: { deletedAt: null } },
    include: {
      product: { select: { id: true, name: true, lowStockThreshold: true, slug: true } },
    },
  });

  const ownerLocale = await resolveSmsLocaleForOwner();
  const storeName = await getStoreNameForLocale(ownerLocale);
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
    const product = await localizedProductName(v.product.id, ownerLocale);
    await sendSmsTemplate(
      settings.ownerPhone,
      "OWNER_LOW_STOCK",
      {
        product,
        sku: v.sku,
        quantity: formatQuantity(available, ownerLocale),
        storeName,
      },
      ownerLocale,
    );
    await prisma.productVariant.update({
      where: { id: v.id },
      data: { lowStockAlertActive: true },
    });
    notified += 1;
  }
  return { notified, examined: variants.length, rearmed };
}
