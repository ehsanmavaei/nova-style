"use client";

import { Link } from "@/i18n/navigation";
import { useEffect, useState } from "react";
import { useShopI18n } from "@/hooks/use-shop-i18n";

type CartItem = {
  id: string;
  productName: string;
  quantity: number;
  lineTotal: number;
};

export function CartDrawerTrigger({ startOpen = false }: { startOpen?: boolean }) {
  const { t, money } = useShopI18n();
  const [open, setOpen] = useState(startOpen);
  const [count, setCount] = useState(0);
  const [subtotal, setSubtotal] = useState(0);
  const [items, setItems] = useState<CartItem[]>([]);

  async function refresh() {
    const res = await fetch("/api/cart");
    if (!res.ok) return;
    const j = (await res.json()) as { items: CartItem[]; subtotal: number };
    setItems(j.items);
    setSubtotal(j.subtotal);
    setCount(j.items.reduce((s, i) => s + i.quantity, 0));
  }

  useEffect(() => {
    void refresh();
    const onUpdate = () => void refresh();
    window.addEventListener("cart:updated", onUpdate);
    return () => window.removeEventListener("cart:updated", onUpdate);
  }, []);

  return (
    <>
      <button
        type="button"
        data-testid="cart-drawer-trigger"
        className="relative rounded-2xl border border-gray-200 bg-white px-3 py-1.5 text-sm"
        onClick={() => {
          void refresh();
          setOpen(true);
        }}
      >
        {t("cart.drawerTitle")}
        {count > 0 && (
          <span className="absolute -top-2 -start-2 rounded-full bg-[var(--color-primary)] px-1.5 text-xs text-white">
            {count}
          </span>
        )}
      </button>
      {open && (
        <div
          data-testid="cart-drawer"
          className="fixed inset-0 z-50 flex justify-end bg-black/40"
          role="dialog"
          aria-modal="true"
        >
          <div className="flex h-full w-full max-w-md flex-col bg-[var(--page-bg)] shadow-xl">
            <div className="flex items-center justify-between border-b border-gray-100 p-4">
              <h2 className="font-semibold">{t("cart.drawerTitle")}</h2>
              <button type="button" className="text-sm text-gray-600" onClick={() => setOpen(false)}>
                {t("cart.close")}
              </button>
            </div>
            <ul className="flex-1 overflow-y-auto p-4 text-sm">
              {items.length === 0 ? (
                <li className="text-gray-500">{t("cart.empty")}</li>
              ) : (
                items.map((i) => (
                  <li key={i.id} className="mb-3 flex justify-between gap-2">
                    <span>{i.productName}</span>
                    <span>
                      {i.quantity} × {money(i.lineTotal / i.quantity)}
                    </span>
                  </li>
                ))
              )}
            </ul>
            <div className="space-y-2 border-t border-gray-100 p-4">
              <div className="flex justify-between font-semibold">
                <span>{t("cart.subtotal")}</span>
                <span>{money(subtotal)}</span>
              </div>
              <Link
                href="/cart"
                className="block rounded-2xl border border-gray-200 bg-white py-2.5 text-center text-sm"
                onClick={() => setOpen(false)}
              >
                {t("cart.viewCart")}
              </Link>
              <Link
                href="/checkout"
                className="block rounded-2xl bg-[var(--color-primary)] py-2.5 text-center text-sm font-medium text-white"
                onClick={() => setOpen(false)}
              >
                {t("cart.checkout")}
              </Link>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
