import { Skeleton } from "@/components/ui/skeleton";

/** Matches `StoreHeaderStatic` sticky shell (mobile + desktop nav row). */
export function StoreHeaderSkeleton() {
  return (
    <header className="sticky top-0 z-40 border-b border-gray-100 bg-[var(--page-bg)]" aria-hidden>
      <div className="mx-auto max-w-[1320px] px-4 py-3 md:px-8">
        <div className="grid grid-cols-3 items-center gap-2 md:flex md:gap-6">
          <Skeleton className="h-10 w-10 shrink-0 rounded-xl justify-self-start" />
          <Skeleton className="h-8 w-[7.5rem] justify-self-center md:order-first md:justify-self-start" />
          <div className="col-start-3 flex items-center justify-end gap-2 md:ms-auto md:flex-1 md:justify-end">
            <Skeleton className="hidden h-11 min-h-[44px] flex-1 rounded-2xl md:block md:max-w-xl lg:max-w-2xl" />
            <Skeleton className="hidden h-10 w-28 rounded-2xl lg:block" />
            <Skeleton className="h-10 w-10 rounded-xl lg:hidden" />
            <Skeleton className="h-10 w-10 rounded-xl lg:hidden" />
          </div>
        </div>
        <Skeleton className="mt-2 h-11 min-h-[44px] w-full rounded-2xl md:hidden" />
      </div>
      <div className="hidden min-h-[3.25rem] border-t border-gray-100 bg-[var(--surface-muted)] lg:block">
        <div className="mx-auto flex max-w-[1320px] items-center justify-center gap-8 px-8 py-3">
          <Skeleton className="h-5 w-36" />
          <Skeleton className="h-5 w-20" />
          <Skeleton className="h-5 w-24" />
          <Skeleton className="h-5 w-28" />
        </div>
      </div>
    </header>
  );
}

export function StoreFooterSkeleton() {
  return (
    <footer className="mt-10 min-h-[18rem] overflow-hidden rounded-b-[1.75rem] bg-[var(--surface-muted)]" aria-hidden>
      <div className="mx-auto max-w-[1320px] px-4 py-10 md:px-8 md:py-12">
        <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-3 md:col-span-2 lg:col-span-1">
            <Skeleton className="h-5 w-40" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-11/12" />
          </div>
          {Array.from({ length: 3 }, (_, i) => (
            <div key={i} className="space-y-2">
              <Skeleton className="h-5 w-24" />
              <Skeleton className="h-4 w-20" />
              <Skeleton className="h-4 w-28" />
              <Skeleton className="h-4 w-24" />
            </div>
          ))}
        </div>
      </div>
    </footer>
  );
}

export function MobileBottomNavSkeleton() {
  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-30 border-t border-gray-200 bg-white/95 backdrop-blur md:hidden"
      aria-hidden
    >
      <ul className="mx-auto grid max-w-lg grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <li key={i} className="flex flex-col items-center px-2 py-2">
            <Skeleton className="h-3 w-12" />
          </li>
        ))}
      </ul>
    </nav>
  );
}