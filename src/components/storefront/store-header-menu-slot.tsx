"use client";

import { useShopI18n } from "@/hooks/use-shop-i18n";
import dynamic from "next/dynamic";
import type { StoreHeaderLink, StoreNavCategory } from "@/lib/storefront/nav-types";

const MobileHeaderMenu = dynamic(
  () => import("@/components/storefront/mobile-header-menu").then((m) => m.MobileHeaderMenu),
  {
    ssr: false,
    loading: () => <MenuToggleFallback />,
  },
);

function MenuToggleFallback() {
  const { t } = useShopI18n();
  return (
    <span className="rounded-md border border-gray-200 px-2 py-1 text-sm lg:hidden" aria-hidden>
      {t("store.nav.menu")}
    </span>
  );
}

export function StoreHeaderMenuSlot({
  headerLinks,
  categoryLinks,
}: {
  headerLinks: StoreHeaderLink[];
  categoryLinks: StoreNavCategory[];
}) {
  return <MobileHeaderMenu headerLinks={headerLinks} categoryLinks={categoryLinks} />;
}
