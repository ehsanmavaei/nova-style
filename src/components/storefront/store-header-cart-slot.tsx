"use client";

import dynamic from "next/dynamic";

const CartDrawerTrigger = dynamic(
  () => import("@/components/storefront/cart-drawer").then((m) => m.CartDrawerTrigger),
  { ssr: false, loading: () => <span className="inline-block h-10 w-10 shrink-0" aria-hidden /> },
);

export function StoreHeaderCartSlot() {
  return <CartDrawerTrigger />;
}
