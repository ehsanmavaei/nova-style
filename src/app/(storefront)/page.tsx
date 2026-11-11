import { BannerPlacement } from "@prisma/client";
import { HomepageSections } from "@/components/storefront/homepage-sections";
import { prisma } from "@/server/db/prisma";
import {
  loadDiscountedProducts,
  loadHomepageSections,
  loadNewArrivals,
  loadStoreShellData,
} from "@/server/storefront/nav";
import { loadActiveBanners } from "@/server/storefront/load-banners";

export const revalidate = 300;

export default async function StoreHomePage() {
  const [sections, newest, discounted, shell, heroBanners, genderCats] = await Promise.all([
    loadHomepageSections(),
    loadNewArrivals(12),
    loadDiscountedProducts(12),
    loadStoreShellData(),
    loadActiveBanners(BannerPlacement.HERO),
    prisma.category.findMany({
      where: {
        slug: { in: ["lebas-zanane", "lebas-mardane", "lebas-bachegane"] },
        deletedAt: null,
      },
      select: { slug: true, imageKey: true },
    }),
  ]);

  const categoryImageBySlug = Object.fromEntries(genderCats.map((c) => [c.slug, c.imageKey]));

  return (
    <main className="w-full overflow-x-hidden">
      <HomepageSections
        sections={sections}
        heroBanners={heroBanners}
        navCategories={shell.navCategories}
        newest={newest}
        discounted={discounted}
        instagramHandle={shell.settings?.instagram}
        categoryImageBySlug={categoryImageBySlug}
      />
    </main>
  );
}
