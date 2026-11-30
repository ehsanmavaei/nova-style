import type { ShopLocale } from "@/i18n/config";
import { prisma } from "@/server/db/prisma";
import { getStoreDefaultLocale } from "@/lib/i18n/resolve-locale";
import { ShopLocale as PrismaShopLocale } from "@prisma/client";

function fromDb(value: PrismaShopLocale | null | undefined): ShopLocale | null {
  if (value === PrismaShopLocale.fa || value === PrismaShopLocale.en) {
    return value;
  }
  return null;
}

/** Order SMS: order.locale → customer preferredLocale → store default. */
export async function resolveSmsLocaleForOrder(orderId: string): Promise<ShopLocale> {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    select: {
      locale: true,
      customer: { select: { preferredLocale: true } },
    },
  });
  if (!order) return getStoreDefaultLocale();
  const fromOrder = fromDb(order.locale);
  if (fromOrder) return fromOrder;
  const fromCustomer = fromDb(order.customer?.preferredLocale);
  if (fromCustomer) return fromCustomer;
  return getStoreDefaultLocale();
}

/** OTP and similar request-scoped SMS. */
export async function resolveSmsLocaleForCustomer(
  customerId: string | null | undefined,
  requestLocale: ShopLocale,
): Promise<ShopLocale> {
  if (customerId) {
    const customer = await prisma.customer.findUnique({
      where: { id: customerId },
      select: { preferredLocale: true },
    });
    const preferred = fromDb(customer?.preferredLocale);
    if (preferred) return preferred;
  }
  return requestLocale;
}

/** Owner / staff-targeted operational alerts. */
export async function resolveSmsLocaleForOwner(): Promise<ShopLocale> {
  return getStoreDefaultLocale();
}