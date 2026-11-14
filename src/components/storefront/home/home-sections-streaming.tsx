import { Suspense } from "react";
import { BannerPlacement, HomepageSectionType } from "@prisma/client";
import { NovaHomeHeroSlider } from "@/components/storefront/nova/home-hero-slider";
import { NovaGenderCategoryCards } from "@/components/storefront/nova/gender-category-cards";
import { NovaTrustSection } from "@/components/storefront/nova/trust-section";
import { NovaProductCarousel } from "@/components/storefront/nova/product-carousel";
import { NovaInstagramStrip } from "@/components/storefront/nova/instagram-strip";
import {
  NovaSectionHeading,
  NovaSectionViewAllMobile,
  NovaTitleIcon,
} from "@/components/storefront/nova/section-heading";
import { HomeCategoryStrip } from "@/components/storefront/home/home-category-strip";
import {
  HOME_PAGE_INNER_CLASS,
  HomeCategoriesSectionSkeleton,
  HomeHeroSkeleton,
  HomeProductCarouselSectionSkeleton,
  HomeTrustSectionSkeleton,
  HomeGenderCardsSkeleton,
} from "@/components/storefront/storefront-page-skeletons";
import { CategoryStripSkeleton } from "@/components/storefront/nova/category-strip-scroller";
import { loadDiscountedProducts, loadNewArrivals, loadStoreShellData } from "@/server/storefront/nav";
import { loadActiveBanners } from "@/server/storefront/load-banners";
import { loadHomeCategoryCards } from "@/server/storefront/home-category-cards";

type Section = { type: HomepageSectionType; sortOrder: number };

async function HomeBannerSection() {
  const heroBanners = await loadActiveBanners(BannerPlacement.HERO);
  if (heroBanners.length === 0) {
    return <div className="h-0 overflow-hidden" aria-hidden />;
  }
  return <NovaHomeHeroSlider banners={heroBanners} />;
}

async function HomeGenderCardsSection() {
  const homeCategoryCards = await loadHomeCategoryCards();
  if (!homeCategoryCards.length) {
    return null;
  }
  return <NovaGenderCategoryCards cards={homeCategoryCards} />;
}

async function HomeNewArrivalsSection() {
  const newest = await loadNewArrivals(12);
  if (newest.length === 0) {
    return null;
  }
  return (
    <section className="space-y-5">
      <NovaSectionHeading title="محصولات جدید" icon={<NovaTitleIcon />} viewAllHref="/search?sort=new" />
      <NovaProductCarousel products={newest} />
      <NovaSectionViewAllMobile href="/search?sort=new" />
    </section>
  );
}

async function HomeDiscountedSection() {
  const discounted = await loadDiscountedProducts(12);
  if (discounted.length === 0) {
    return null;
  }
  return (
    <section className="space-y-5">
      <NovaSectionHeading
        title="محصولات دارای تخفیف"
        icon={<NovaTitleIcon />}
        viewAllHref="/search?sort=sale"
      />
      <NovaProductCarousel products={discounted} showDiscountBadge />
      <NovaSectionViewAllMobile href="/search?sort=sale" />
    </section>
  );
}

async function HomeSocialSection() {
  const { settings } = await loadStoreShellData();
  return <NovaInstagramStrip handle={settings?.instagram} />;
}

function HomeSectionBlock({ section }: { section: Section }) {
  switch (section.type) {
    case HomepageSectionType.BANNER:
      return (
        <Suspense fallback={<HomeHeroSkeleton />}>
          <HomeBannerSection />
        </Suspense>
      );
    case HomepageSectionType.CATEGORIES:
      return (
        <div className="space-y-8 md:space-y-10">
          <Suspense fallback={<CategoryStripSkeleton />}>
            <HomeCategoryStrip />
          </Suspense>
          <Suspense fallback={<HomeGenderCardsSkeleton />}>
            <HomeGenderCardsSection />
          </Suspense>
        </div>
      );
    case HomepageSectionType.TRUST:
      return <NovaTrustSection />;
    case HomepageSectionType.NEW_ARRIVALS:
      return (
        <Suspense fallback={<HomeProductCarouselSectionSkeleton />}>
          <HomeNewArrivalsSection />
        </Suspense>
      );
    case HomepageSectionType.DISCOUNTED:
      return (
        <Suspense fallback={<HomeProductCarouselSectionSkeleton />}>
          <HomeDiscountedSection />
        </Suspense>
      );
    case HomepageSectionType.SOCIAL:
      return (
        <Suspense fallback={<HomeProductCarouselSectionSkeleton />}>
          <HomeSocialSection />
        </Suspense>
      );
    case HomepageSectionType.FEATURED:
    case HomepageSectionType.BESTSELLERS:
    case HomepageSectionType.BRANDS:
    case HomepageSectionType.NEWSLETTER:
      return null;
    default:
      return null;
  }
}

export function HomepageSectionsStreaming({ sections }: { sections: Section[] }) {
  return (
    <div className={HOME_PAGE_INNER_CLASS}>
      {sections.map((section) => (
        <HomeSectionBlock key={`${section.type}-${section.sortOrder}`} section={section} />
      ))}
    </div>
  );
}

/** Full-page fallback while section config is still loading (matches typical home order). */
export function HomepageConfigSkeleton() {
  return (
    <div className={HOME_PAGE_INNER_CLASS}>
      <HomeHeroSkeleton />
      <HomeCategoriesSectionSkeleton />
      <HomeTrustSectionSkeleton />
      <HomeProductCarouselSectionSkeleton />
      <HomeProductCarouselSectionSkeleton />
    </div>
  );
}