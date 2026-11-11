import { Prisma } from "@prisma/client";
import { prisma } from "@/server/db/prisma";

export type ShippingQuote = {
  methodId: string;
  methodName: string;
  cost: number;
  snapshot: Prisma.JsonObject;
};

export async function quoteShippingForAddress(
  provinceId: string,
  cityId: string,
): Promise<ShippingQuote | null> {
  const locations = await prisma.shippingZoneLocation.findMany({
    where: { provinceId, zone: { isActive: true } },
    include: {
      zone: {
        include: {
          rates: {
            include: { method: true },
            orderBy: { minValue: "asc" },
          },
        },
      },
    },
  });
  const location =
    locations.find((l) => l.cityId === cityId) ??
    locations.find((l) => l.cityId === null);
  if (!location?.zone.rates.length) {
    return null;
  }
  const rate = location.zone.rates.find((r) => r.method.isActive) ?? location.zone.rates[0];
  if (!rate) {
    return null;
  }
  const cost = rate.cost;
  return {
    methodId: rate.methodId,
    methodName: rate.method.name,
    cost,
    snapshot: {
      zoneId: location.zoneId,
      rateId: rate.id,
      basis: rate.basis,
      provider: rate.method.provider,
    } satisfies Prisma.JsonObject,
  };
}

export async function listShippingQuotesForAddress(provinceId: string, cityId: string) {
  const quote = await quoteShippingForAddress(provinceId, cityId);
  return quote ? [quote] : [];
}
