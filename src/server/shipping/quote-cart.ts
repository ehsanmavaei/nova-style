import { ShippingRateBasis } from "@prisma/client";
import { Prisma } from "@prisma/client";
import type { ShopLocale } from "@/i18n/config";
import { localizedShippingMethodName } from "@/server/content/checkout-snapshots";
import { prisma } from "@/server/db/prisma";

export type ShippingOption = {
  methodId: string;
  methodName: string;
  cost: number;
  snapshot: Prisma.JsonObject;
};

export type CartShippingInput = {
  provinceId: string;
  cityId: string;
  subtotalAfterDiscount: number;
  totalWeightGrams: number;
  freeShippingForced?: boolean;
};

function rateMatches(basis: ShippingRateBasis, metric: number, min: number, max: number): boolean {
  return metric >= min && metric <= max;
}

export async function quoteShippingForCart(
  input: CartShippingInput,
  locale: ShopLocale = "fa",
): Promise<ShippingOption[]> {
  const settings = await prisma.storeSettings.findUnique({ where: { id: 1 } });
  const freeThreshold = settings?.freeShippingThreshold;
  const forceFree =
    input.freeShippingForced ||
    (freeThreshold != null && freeThreshold > 0 && input.subtotalAfterDiscount >= freeThreshold);

  const locations = await prisma.shippingZoneLocation.findMany({
    where: { provinceId: input.provinceId, zone: { isActive: true } },
    include: {
      zone: {
        include: {
          rates: {
            where: { method: { isActive: true } },
            include: { method: true },
            orderBy: { cost: "asc" },
          },
        },
      },
    },
  });
  const location =
    locations.find((l) => l.cityId === input.cityId) ??
    locations.find((l) => l.cityId === null);
  if (!location) {
    return [];
  }

  const options: ShippingOption[] = [];
  for (const rate of location.zone.rates) {
    const metric =
      rate.basis === ShippingRateBasis.WEIGHT ? input.totalWeightGrams : input.subtotalAfterDiscount;
    if (!rateMatches(rate.basis, metric, rate.minValue, rate.maxValue)) {
      continue;
    }
    let cost = rate.cost;
    if (rate.freeAbove != null && input.subtotalAfterDiscount >= rate.freeAbove) {
      cost = 0;
    }
    if (forceFree) {
      cost = 0;
    }
    const methodName = await localizedShippingMethodName(rate.methodId, locale);
    options.push({
      methodId: rate.methodId,
      methodName: methodName || rate.method.name,
      cost,
      snapshot: {
        zoneId: location.zoneId,
        rateId: rate.id,
        basis: rate.basis,
        provider: rate.method.provider,
        freeShippingApplied: forceFree,
      } satisfies Prisma.JsonObject,
    });
  }
  return options;
}

export function cartTotalWeightGrams(
  lines: { quantity: number; weightGrams: number | null; productWeightGrams: number | null }[],
): number {
  return lines.reduce((sum, line) => {
    const w = line.weightGrams ?? line.productWeightGrams ?? 500;
    return sum + w * line.quantity;
  }, 0);
}
