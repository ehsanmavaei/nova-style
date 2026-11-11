"use client";

import dynamic from "next/dynamic";
import type { StoreHeaderLink, StoreNavCategory } from "@/lib/storefront/nav-types";
import { StoreHeader } from "@/components/storefront/store-header";

const MobileBottomNav = dynamic(
  () => import("@/components/storefront/mobile-bottom-nav").then((m) => m.MobileBottomNav),
  { ssr: false },
);

export function DeferredStoreChrome({
  storeName,
  headerLinks,
  navCategories,
  categoryHref,
}: {
  storeName: string;
  headerLinks: StoreHeaderLink[];
  navCategories: StoreNavCategory[];
  categoryHref: string;
}) {
  return (
    <>
      <StoreHeader storeName={storeName} headerLinks={headerLinks} categories={navCategories} />
      <MobileBottomNav categoryHref={categoryHref} />
    </>
  );
}
