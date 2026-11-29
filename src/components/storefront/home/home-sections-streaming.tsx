import Image from "next/image";
import { Link } from "@/i18n/navigation";
import { Suspense } from "react";
import { BannerPlacement, HomepageSectionType } from "@prisma/client";
import { mediaUrlFromKey } from "@/lib/media";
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
import {
  loadBestsellers,
  loadDiscountedProducts,
  loadFeaturedProducts,
  loadHomeBrands,
  loadNewArrivals,
  loadStoreShellData,
} from "@/server/storefront/nav";
import { loadActiveBanners } from "@/server/storefront/load-banners";
import { loadHomeCategoryCards } from "@/server/storefront/home-category-cards";
import {
  filterProductsForHomeCarousel,
  hasHomeCarouselProducts,
} from "@/lib/homepage/carousel-products";
import { getActiveLocale, t } from "@/lib/i18n";

type Section = { type: HomepageSectionType; sortOrder: number };

async function HomeBannerSection() {
  const locale = getActiveLocale();
  const heroBanners = await loadActiveBanners(BannerPlacement.HERO, locale);
  if (heroBanners.length === 0) {
    return null;
  }
  return <NovaHomeHeroSlider banners={heroBanners} />;
}

async function HomeGenderCardsSection() {
  const homeCategoryCards = await loadHomeCategoryCards(getActiveLocale());
  if (!homeCategoryCards.length) {
    return null;
  }
  return <NovaGenderCategoryCards cards={homeCategoryCards} />;
}

async function HomeNewArrivalsSection() {
  const newest = await loadNewArrivals(24, getActiveLocale());
  if (!hasHomeCarouselProducts(newest)) {
    return null;
  }
  const products = filterProductsForHomeCarousel(newest);
  return (
    <section className="space-y-5" data-testid="home-section-new-arrivals">
      <NovaSectionHeading title={t("store.sections.newArrivals")} icon={<NovaTitleIcon />} viewAllHref="/search?sort=new" />
      <NovaProductCarousel products={products} />
      <NovaSectionViewAllMobile href="/search?sort=new" label={t("store.sections.viewAll")} />
    </section>
  );
}

async function HomeDiscountedSection() {
  const discounted = await loadDiscountedProducts(24, getActiveLocale());
  if (!hasHomeCarouselProducts(discounted)) {
    return null;
  }
  const products = filterProductsForHomeCarousel(discounted);
  return (
    <section className="space-y-5">
      <NovaSectionHeading
        title={t("store.sections.discounted")}
        icon={<NovaTitleIcon />}
        viewAllHref="/search?sort=sale"
      />
      <NovaProductCarousel products={products} showDiscountBadge />
      <NovaSectionViewAllMobile href="/search?sort=sale" label={t("store.sections.viewAll")} />
    </section>
  );
}

async function HomeSocialSection() {
  const { settings } = await loadStoreShellData(getActiveLocale());
  return <NovaInstagramStrip handle={settings?.instagram} />;
}

async function HomeTrustSection() {
  const { settings } = await loadStoreShellData(getActiveLocale());
  return <NovaTrustSection title={settings?.storeName} body={settings?.defaultSeoDescription} />;
}

async function HomeFeaturedSection() {
  const featured = await loadFeaturedProducts(24, getActiveLocale());
  if (!hasHomeCarouselProducts(featured)) {
    return null;
  }
  const products = filterProductsForHomeCarousel(featured);
  return (
    <section className="space-y-5">
      <NovaSectionHeading title={t("store.sections.featured")} icon={<NovaTitleIcon />} />
      <NovaProductCarousel products={products} />
    </section>
  );
}

async function HomeBestsellersSection() {
  const bestsellers = await loadBestsellers(24, getActiveLocale());
  if (!hasHomeCarouselProducts(bestsellers)) {
    return null;
  }
  const products = filterProductsForHomeCarousel(bestsellers);
  return (
    <section className="space-y-5">
      <NovaSectionHeading title={t("store.sections.bestsellers")} icon={<NovaTitleIcon />} />
      <NovaProductCarousel products={products} />
    </section>
  );
}

async function HomeBrandsSection() {
  const brands = await loadHomeBrands();
  if (!brands.length) {
    return null;
  }
  return (
    <section className="space-y-5">
      <NovaSectionHeading title={t("store.sections.brands")} icon={<NovaTitleIcon />} />
      <div className="flex gap-3 overflow-x-auto pb-2 md:gap-4">
        {brands.map((brand) => (
          <Link
            key={brand.slug}
            href={`/brand/${brand.slug}`}
            className="flex h-20 w-28 shrink-0 items-center justify-center rounded-2xl bg-[var(--surface-muted)] px-3 ring-1 ring-gray-100 transition hover:ring-[var(--color-primary)] md:h-24 md:w-32"
          >
            {brand.logoKey ? (
              <Image
                src={mediaUrlFromKey(brand.logoKey)}
                alt={brand.name}
                width={112}
                height={56}
                unoptimized
                className="max-h-14 w-auto object-contain"
              />
            ) : (
              <span className="text-center text-sm font-medium text-gray-800">{brand.name}</span>
            )}
          </Link>
        ))}
      </div>
    </section>
  );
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
        <div className="space-y-8 md:space-y-10" data-testid="home-section-categories">
          <Suspense fallback={<CategoryStripSkeleton />}>
            <HomeCategoryStrip />
          </Suspense>
          <Suspense fallback={<HomeGenderCardsSkeleton />}>
            <HomeGenderCardsSection />
          </Suspense>
        </div>
      );
    case HomepageSectionType.TRUST:
      return (
        <Suspense fallback={<HomeTrustSectionSkeleton />}>
          <HomeTrustSection />
        </Suspense>
      );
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
      return (
        <Suspense fallback={<HomeProductCarouselSectionSkeleton />}>
          <HomeFeaturedSection />
        </Suspense>
      );
    case HomepageSectionType.BESTSELLERS:
      return (
        <Suspense fallback={<HomeProductCarouselSectionSkeleton />}>
          <HomeBestsellersSection />
        </Suspense>
      );
    case HomepageSectionType.BRANDS:
      return (
        <Suspense fallback={<HomeProductCarouselSectionSkeleton />}>
          <HomeBrandsSection />
        </Suspense>
      );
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
      <HomeProductCarouselSectionSkeleton />
      <HomeProductCarouselSectionSkeleton />
      <HomeProductCarouselSectionSkeleton />
      <HomeProductCarouselSectionSkeleton />
      <HomeTrustSectionSkeleton />
      <HomeProductCarouselSectionSkeleton />
      <HomeProductCarouselSectionSkeleton />
    </div>
  );
}