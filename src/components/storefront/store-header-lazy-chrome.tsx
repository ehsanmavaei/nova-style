"use client";

import { useShopI18n } from "@/hooks/use-shop-i18n";
import { useCallback, useState } from "react";
import type { StoreHeaderLink, StoreNavCategory } from "@/lib/storefront/nav-types";

type MenuModule = typeof import("@/components/storefront/mobile-header-menu");
type CartModule = typeof import("@/components/storefront/cart-drawer");

export function StoreHeaderLazyMenu({
  headerLinks,
  categoryLinks,
}: {
  headerLinks: StoreHeaderLink[];
  categoryLinks: StoreNavCategory[];
}) {
  const { t } = useShopI18n();
  const [menu, setMenu] = useState<MenuModule | null>(null);
  const [startOpen, setStartOpen] = useState(false);

  const onFirstTap = useCallback(async () => {
    if (!menu) {
      const mod = await import("@/components/storefront/mobile-header-menu");
      setMenu(mod);
      setStartOpen(true);
    }
  }, [menu]);

  if (menu) {
    const { MobileHeaderMenu } = menu;
    return <MobileHeaderMenu headerLinks={headerLinks} categoryLinks={categoryLinks} startOpen={startOpen} />;
  }

  return (
    <button
      type="button"
      data-testid="mobile-menu-toggle"
      className="rounded-md border border-gray-200 px-2 py-1 text-sm lg:hidden"
      onClick={() => void onFirstTap()}
    >
      {t("store.nav.menu")}
    </button>
  );
}

export function StoreHeaderLazyCart({ variant = "text" }: { variant?: "text" | "icon" }) {
  const { t } = useShopI18n();
  const [cart, setCart] = useState<CartModule | null>(null);
  const [startOpen, setStartOpen] = useState(false);

  const onFirstTap = useCallback(async () => {
    if (!cart) {
      const mod = await import("@/components/storefront/cart-drawer");
      setCart(mod);
      setStartOpen(true);
    }
  }, [cart]);

  if (cart) {
    const { CartDrawerTrigger } = cart;
    return <CartDrawerTrigger startOpen={startOpen} />;
  }

  return (
    <button
      type="button"
      data-testid="cart-drawer-trigger"
      className={
        variant === "icon"
          ? "inline-flex h-10 min-w-10 items-center justify-center rounded-full border border-gray-200 text-gray-700"
          : "inline-flex h-10 min-w-10 items-center justify-center rounded-md border border-gray-200 px-2 text-sm text-gray-700"
      }
      aria-label={t("store.nav.cart")}
      onClick={() => void onFirstTap()}
    >
      {variant === "icon" ? <CartBagIcon /> : t("store.nav.cartShort")}
    </button>
  );
}

function CartBagIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path d="M7 8h14l-1.2 11H8.2L7 8z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
      <path d="M9 8V6a3 3 0 116 0v2" stroke="currentColor" strokeWidth="1.4" />
    </svg>
  );
}
