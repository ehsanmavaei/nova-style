import { Suspense } from "react";
import {
  MobileBottomNavSkeleton,
  StoreFooterSkeleton,
  StoreHeaderSkeleton,
} from "@/components/storefront/store-chrome-skeleton";
import { StorefrontFooter, StorefrontHeader, StorefrontMobileNav } from "@/components/storefront/storefront-chrome";

/** Header/footer stream in — chrome skeleton shows immediately (no blank top). */
export const dynamic = "force-dynamic";

export default function StorefrontLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen overflow-x-hidden bg-[var(--page-bg)] pb-20 md:pb-0">
      <Suspense fallback={<StoreHeaderSkeleton />}>
        <StorefrontHeader />
      </Suspense>
      {children}
      <Suspense fallback={<StoreFooterSkeleton />}>
        <StorefrontFooter />
      </Suspense>
      <Suspense fallback={<MobileBottomNavSkeleton />}>
        <StorefrontMobileNav />
      </Suspense>
    </div>
  );
}