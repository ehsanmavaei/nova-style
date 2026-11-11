"use client";

import { useEffect, useState } from "react";
import { CartCouponBox } from "./cart-coupon-box";

export function CartCouponSection() {
  const [cart, setCart] = useState({
    couponCode: null as string | null,
    discountTotal: 0,
    couponError: null as string | null,
  });
  useEffect(() => {
    void fetch("/api/cart")
      .then((r) => r.json())
      .then((j: typeof cart) => setCart(j));
  }, []);
  return (
    <CartCouponBox
      {...cart}
      onChange={() => {
        void fetch("/api/cart")
          .then((r) => r.json())
          .then((j: typeof cart) => setCart(j));
      }}
    />
  );
}
