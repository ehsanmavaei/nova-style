import { CategoryStripSkeleton } from "@/components/storefront/nova/category-strip-scroller";
import { novaStorefrontMain } from "@/components/storefront/nova/nova-surface";
import { Skeleton } from "@/components/ui/skeleton";
import { Card } from "@/components/ui/card";
import { SkeletonProductCard, SkeletonProductGrid, SkeletonTextLines } from "@/components/ui/skeletons";

/** Same wrapper as `HomepageSections`. */
export const HOME_PAGE_INNER_CLASS =
  "mx-auto flex w-full max-w-[1320px] flex-col gap-10 px-4 py-6 md:gap-14 md:px-8 md:py-10";

/** Matches `NovaHomeHeroSlider` outer section. */
export function HomeHeroSkeleton() {
  return (
    <section
      className="relative min-h-[280px] overflow-hidden rounded-3xl bg-[var(--surface-muted)] md:min-h-[min(450px,52vw)]"
      aria-hidden
    />
  );
}

export function HomeGenderCardsSkeleton() {
  return (
    <div className="space-y-5">
      <div className="flex items-center gap-2">
        <Skeleton className="h-6 w-6 rounded-full" />
        <Skeleton className="h-6 w-40" />
      </div>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-4">
        {Array.from({ length: 3 }, (_, i) => (
          <div
            key={i}
            className={`rounded-3xl bg-[var(--surface-muted)] p-2.5 ${i === 0 ? "col-span-2 md:col-span-1" : ""}`}
          >
            <Skeleton className="aspect-[4/5] w-full rounded-xl" />
            <div className="mt-2.5 flex items-center justify-between gap-2 px-0.5">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-8 w-8 shrink-0 rounded-full" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/** Matches `HomepageSections` categories block spacing. */
export function HomeCategoriesSectionSkeleton() {
  return (
    <div className="space-y-8 md:space-y-10">
      <CategoryStripSkeleton />
      <HomeGenderCardsSkeleton />
    </div>
  );
}

/** Matches `NovaProductCarousel` row + heading. */
export function HomeProductCarouselSectionSkeleton() {
  return (
    <section className="min-h-[17.5rem] space-y-5 md:min-h-[20rem]">
      <div className="flex items-center gap-2 md:gap-3">
        <Skeleton className="h-6 w-6 shrink-0 rounded-full" />
        <Skeleton className="h-6 w-36 md:h-7" />
        <span className="hidden h-px min-w-[2rem] flex-1 bg-gray-200 md:block" aria-hidden />
      </div>
      <div className="flex gap-4 overflow-hidden pb-2">
        {Array.from({ length: 5 }, (_, i) => (
          <div
            key={i}
            className="w-[44vw] shrink-0 sm:w-[11.75rem] md:w-[calc((100%-4rem)/5)] md:max-w-[15rem]"
          >
            <SkeletonProductCard />
          </div>
        ))}
      </div>
      <Skeleton className="mx-auto h-11 w-full max-w-xs rounded-2xl md:hidden" />
    </section>
  );
}

/** Matches `NovaTrustSection`. */
export function HomeTrustSectionSkeleton() {
  return (
    <section className="min-h-[220px] space-y-5 md:min-h-[240px] md:space-y-6">
      <div className="flex items-center gap-2">
        <Skeleton className="h-6 w-6 rounded-full" />
        <Skeleton className="h-6 w-52 md:h-7" />
      </div>
      <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-4 md:gap-5">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="min-h-[9.5rem] rounded-2xl" />
        ))}
      </div>
    </section>
  );
}

export function StoreHomePageSkeleton() {
  return (
    <main className="w-full overflow-x-hidden">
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
    </main>
  );
}

export function StoreSearchPageSkeleton() {
  return (
    <main className={`${novaStorefrontMain} overflow-x-hidden space-y-6`}>
      <Skeleton className="h-8 w-32 md:h-9" />
      <div className="space-y-3">
        <div className="flex gap-2">
          <Skeleton className="h-10 min-h-[40px] flex-1 rounded-md" />
          <Skeleton className="h-10 w-24 rounded-md" />
        </div>
      </div>
      <div className="space-y-2">
        <Skeleton className="h-5 w-28" />
        <div className="flex flex-wrap gap-2">
          {Array.from({ length: 5 }, (_, i) => (
            <Skeleton key={i} className="h-9 w-20 rounded-xl" />
          ))}
        </div>
      </div>
      <Skeleton className="h-4 w-24" />
      <SkeletonProductGrid count={8} cols="grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4" />
      <div className="flex justify-center gap-2 pt-2">
        <Skeleton className="h-11 w-24 rounded-xl" />
        <Skeleton className="h-5 w-20 self-center" />
        <Skeleton className="h-11 w-24 rounded-xl" />
      </div>
    </main>
  );
}

export function StoreCategoryPageSkeleton() {
  return (
    <main className={`${novaStorefrontMain} overflow-x-hidden`}>
      <nav className="mb-4 flex items-center gap-2" aria-hidden>
        <Skeleton className="h-4 w-12" />
        <Skeleton className="h-4 w-4" />
        <Skeleton className="h-4 w-28" />
      </nav>
      <div className="grid gap-6 lg:grid-cols-[260px_1fr]">
        <aside className="hidden min-h-[20rem] rounded-2xl bg-[var(--surface-muted)] lg:block" aria-hidden>
          <div className="space-y-3 p-4">
            <Skeleton className="h-5 w-24" />
            {Array.from({ length: 6 }, (_, i) => (
              <Skeleton key={i} className="h-9 w-full rounded-lg" />
            ))}
          </div>
        </aside>
        <div className="min-w-0 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Skeleton className="h-8 w-40 md:h-9" />
            <Skeleton className="h-10 w-28 rounded-xl" />
          </div>
          <Skeleton className="h-4 w-28" />
          <SkeletonProductGrid count={9} cols="grid-cols-2 gap-3 sm:grid-cols-3" />
          <div className="flex justify-center gap-2 pt-2">
            <Skeleton className="h-11 w-24 rounded-xl" />
            <Skeleton className="h-5 w-16" />
            <Skeleton className="h-11 w-24 rounded-xl" />
          </div>
        </div>
      </div>
    </main>
  );
}

export function StoreProductPageSkeleton() {
  return (
    <main className={`${novaStorefrontMain} overflow-x-hidden pb-28`}>
      <nav className="mb-4 flex flex-wrap items-center gap-2" aria-hidden>
        <Skeleton className="h-4 w-12" />
        <Skeleton className="h-4 w-20" />
        <Skeleton className="h-4 w-32" />
      </nav>
      <div className="grid gap-8 md:grid-cols-2">
        <Skeleton className="aspect-square w-full min-h-[280px] rounded-2xl" />
        <div className="space-y-4">
          <Skeleton className="h-9 w-4/5" />
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-8 w-40" />
          <Skeleton className="min-h-[2.75rem] w-full rounded-xl" />
          <Skeleton className="h-11 w-full rounded-2xl md:w-48" />
          <Skeleton className="h-10 w-full rounded-xl" />
        </div>
      </div>
      <div className="mt-10 space-y-3">
        <Skeleton className="h-10 w-full rounded-t-xl" />
        <Skeleton className="min-h-[6rem] w-full rounded-b-xl" />
      </div>
    </main>
  );
}

export function StoreCartPageSkeleton() {
  return (
    <main className="mx-auto w-full max-w-3xl space-y-6 overflow-x-hidden px-4 py-8 md:px-8">
      <Skeleton className="h-8 w-28 md:h-9" />
      <div className="min-h-[12rem] divide-y divide-gray-100 overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
        {Array.from({ length: 3 }, (_, i) => (
          <div key={i} className="flex flex-wrap items-center justify-between gap-3 p-4">
            <div className="space-y-2">
              <Skeleton className="h-4 w-40" />
              <Skeleton className="h-3 w-24" />
            </div>
            <Skeleton className="h-9 w-28 rounded-xl" />
            <Skeleton className="h-5 w-20" />
          </div>
        ))}
      </div>
      <Skeleton className="h-24 w-full rounded-2xl" />
      <div className="flex items-center justify-between border-t border-gray-100 pt-4">
        <Skeleton className="h-5 w-20" />
        <Skeleton className="h-7 w-28" />
      </div>
      <Skeleton className="h-11 w-full rounded-2xl" />
    </main>
  );
}

export function StoreCheckoutPageSkeleton() {
  return (
    <main className={`${novaStorefrontMain} max-w-lg space-y-4 overflow-x-hidden`}>
      <Skeleton className="h-8 w-32 md:h-9" />
      <Card className="min-h-[20rem] space-y-4 p-4 md:p-6">
        <div className="flex flex-wrap gap-2">
          {Array.from({ length: 4 }, (_, i) => (
            <Skeleton key={i} className="h-8 min-w-[4.5rem] flex-1 rounded-xl" />
          ))}
        </div>
        <SkeletonTextLines lines={5} />
        <Skeleton className="h-11 w-full rounded-xl" />
      </Card>
    </main>
  );
}

export function AdminDashboardPageSkeleton() {
  return (
    <div className="space-y-6">
      <header className="mb-6 space-y-1">
        <Skeleton className="h-8 w-48" />
      </header>
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {Array.from({ length: 5 }, (_, i) => (
          <Card key={i} className="min-h-[5.5rem] space-y-3 p-4">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-8 w-20" />
          </Card>
        ))}
      </section>
      <section className="grid gap-4 lg:grid-cols-3">
        <Card className="min-h-[16rem] lg:col-span-2">
          <Skeleton className="mx-4 mt-4 h-5 w-36" />
          <Skeleton className="m-4 h-44 w-[calc(100%-2rem)]" />
        </Card>
        <Card className="min-h-[16rem] p-4">
          <Skeleton className="mb-3 h-5 w-32" />
          <SkeletonTextLines lines={5} />
        </Card>
      </section>
      <section className="grid gap-4 lg:grid-cols-2">
        <Card className="min-h-[14rem] p-4" />
        <Card className="min-h-[14rem] p-4" />
      </section>
      <Card className="min-h-[18rem] overflow-hidden p-0">
        <div className="border-b border-gray-100 px-4 py-3">
          <Skeleton className="h-5 w-32" />
        </div>
        <Skeleton className="m-4 h-40 w-[calc(100%-2rem)]" />
      </Card>
    </div>
  );
}

export function AdminListPageSkeleton() {
  return (
    <div className="space-y-4">
      <header className="mb-2 flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-4 w-64 max-w-full" />
        </div>
        <Skeleton className="h-10 w-28 rounded-xl" />
      </header>
      <div className="flex flex-wrap gap-2">
        <Skeleton className="h-10 w-48 rounded-xl" />
        <Skeleton className="h-10 w-32 rounded-xl" />
        <Skeleton className="h-10 w-24 rounded-xl" />
      </div>
      <Card className="min-h-[24rem] overflow-hidden p-0">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-sm">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50/80">
                {Array.from({ length: 5 }, (_, i) => (
                  <th key={i} className="px-4 py-3">
                    <Skeleton className="h-3.5 w-16" />
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {Array.from({ length: 8 }, (_, row) => (
                <tr key={row} className="border-b border-gray-50">
                  {Array.from({ length: 5 }, (_, cell) => (
                    <td key={cell} className="px-4 py-3">
                      <Skeleton className="h-4 w-full max-w-[8rem]" />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}

export function AdminFormPageSkeleton() {
  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-4 w-56" />
      </header>
      <Card className="min-h-[24rem] space-y-4 p-4 md:p-6">
        <SkeletonTextLines lines={6} />
        <div className="grid gap-4 md:grid-cols-2">
          <Skeleton className="h-11 w-full rounded-xl" />
          <Skeleton className="h-11 w-full rounded-xl" />
        </div>
        <Skeleton className="h-48 w-full rounded-xl" />
      </Card>
      <div className="flex gap-2">
        <Skeleton className="h-11 w-28 rounded-xl" />
        <Skeleton className="h-11 w-24 rounded-xl" />
      </div>
    </div>
  );
}