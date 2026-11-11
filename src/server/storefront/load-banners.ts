import { unstable_cache } from "next/cache";
import type { BannerPlacement } from "@prisma/client";
import { prisma } from "@/server/db/prisma";

async function loadActiveBannersUncached(placement: BannerPlacement) {
  const now = new Date();
  return prisma.banner.findMany({
    where: {
      placement,
      isActive: true,
      AND: [
        { OR: [{ startsAt: null }, { startsAt: { lte: now } }] },
        { OR: [{ endsAt: null }, { endsAt: { gte: now } }] },
      ],
    },
    orderBy: { sortOrder: "asc" },
  });
}

export function loadActiveBanners(placement: BannerPlacement) {
  if (process.env.VITEST === "true") return loadActiveBannersUncached(placement);
  return unstable_cache(
    () => loadActiveBannersUncached(placement),
    ["active-banners-v1", placement],
    { revalidate: 300, tags: ["banners"] },
  )();
}
