import { HomepageSectionType } from "@prisma/client";
import { NovaHomeHeroSlider } from "@/components/storefront/nova/home-hero-slider";
import { NovaCategoryIconStrip } from "@/components/storefront/nova/category-icon-strip";
import { NovaGenderCategoryCards } from "@/components/storefront/nova/gender-category-cards";
import { NovaTrustSection } from "@/components/storefront/nova/trust-section";
import { NovaProductCarousel } from "@/components/storefront/nova/product-carousel";
import { NovaInstagramStrip } from "@/components/storefront/nova/instagram-strip";
import {
  NovaSectionHeading,
  NovaSectionViewAllMobile,
  NovaTitleIcon,
} from "@/components/storefront/nova/section-heading";
import type { HomeCategoryCardItem } from "@/server/storefront/home-category-cards";
import {
  filterProductsForHomeCarousel,
  hasHomeCarouselProducts,
} from "@/lib/homepage/carousel-products";
import { t } from "@/lib/i18n";

type Section = { type: HomepageSectionType; sortOrder: number };

type ProductRow = Awaited<ReturnType<typeof import("@/server/storefront/nav").loadNewArrivals>>[number];

type Props = {
  sections: Section[];
  heroBanners: Awaited<ReturnType<typeof import("@/server/storefront/load-banners").loadActiveBanners>>;
  homeCategoryCards: HomeCategoryCardItem[];
  newest: ProductRow[];
  discounted: ProductRow[];
  instagramHandle?: string | null;
};

export function HomepageSections({
  sections,
  heroBanners,
  homeCategoryCards,
  newest,
  discounted,
  instagramHandle,
}: Props) {
  return (
    <div className="mx-auto flex w-full max-w-[1320px] flex-col gap-10 px-4 py-6 md:gap-14 md:px-8 md:py-10">
      {sections.map((section) => {
        switch (section.type) {
          case HomepageSectionType.BANNER:
            return heroBanners.length > 0 ? <NovaHomeHeroSlider key={section.type} banners={heroBanners} /> : null;
          case HomepageSectionType.CATEGORIES:
            return (
              <div key={section.type} className="space-y-8 md:space-y-10">
                <NovaCategoryIconStrip />
                <NovaGenderCategoryCards cards={homeCategoryCards} />
              </div>
            );
          case HomepageSectionType.TRUST:
            return <NovaTrustSection key={section.type} />;
          case HomepageSectionType.NEW_ARRIVALS:
            return hasHomeCarouselProducts(newest) ? (
              <section key={section.type} className="space-y-5">
                <NovaSectionHeading title={t("store.sections.newArrivals")} icon={<NovaTitleIcon />} viewAllHref="/search?sort=new" />
                <NovaProductCarousel products={filterProductsForHomeCarousel(newest)} />
                <NovaSectionViewAllMobile href="/search?sort=new" />
              </section>
            ) : null;
          case HomepageSectionType.DISCOUNTED:
            return hasHomeCarouselProducts(discounted) ? (
              <section key={section.type} className="space-y-5">
                <NovaSectionHeading
                  title={t("store.sections.discounted")}
                  icon={<NovaTitleIcon />}
                  viewAllHref="/search?sort=sale"
                />
                <NovaProductCarousel products={filterProductsForHomeCarousel(discounted)} showDiscountBadge />
                <NovaSectionViewAllMobile href="/search?sort=sale" />
              </section>
            ) : null;
          case HomepageSectionType.SOCIAL:
            return <NovaInstagramStrip key={section.type} handle={instagramHandle} />;
          case HomepageSectionType.FEATURED:
          case HomepageSectionType.BESTSELLERS:
          case HomepageSectionType.BRANDS:
            return null;
          default:
            return null;
        }
      })}
    </div>
  );
}