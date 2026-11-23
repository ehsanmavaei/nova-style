"use client";

import { useEffect, useMemo, useState } from "react";
import { useShopI18n } from "@/hooks/use-shop-i18n";
import { Button } from "@/components/ui/button";
import { VariantPicker } from "@/components/storefront/variant-picker";

export type BuyPanelVariant = {
  id: string;
  sku: string;
  label: string;
  unitPrice: number;
  listPrice: number;
  onSale: boolean;
  available: number;
  allowBackorder: boolean;
};

type Props = {
  productSlug: string;
  productName: string;
  variants: BuyPanelVariant[];
  initialSku: string;
  lowStockShowBelow: number;
};

export function ProductBuyPanel({
  productSlug,
  productName,
  variants,
  initialSku,
  lowStockShowBelow,
}: Props) {
  const { t, money } = useShopI18n();
  const [sku, setSku] = useState(initialSku);
  useEffect(() => {
    setSku(initialSku);
  }, [initialSku]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const selected = useMemo(() => variants.find((v) => v.sku === sku) ?? variants[0], [sku, variants]);
  const canBuy = Boolean(selected && (selected.available > 0 || selected.allowBackorder));

  const stockLabel = !selected
    ? ""
    : selected.available <= 0
      ? selected.allowBackorder
        ? t("store.product.backorder")
        : t("store.product.outOfStock")
      : selected.available <= lowStockShowBelow
        ? t("store.product.onlyLeft", { count: String(selected.available) })
        : t("store.product.inStock", { count: String(selected.available) });

  async function addToCart() {
    if (!selected || !canBuy) return;
    setBusy(true);
    setMessage(null);
    try {
      const res = await fetch("/api/cart/items", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ variantId: selected.id, quantity: 1 }),
      });
      const j = (await res.json()) as { error?: string };
      if (!res.ok) {
        setMessage(j.error ?? t("errors.generic"));
        return;
      }
      setMessage(t("cart.added"));
      window.dispatchEvent(new CustomEvent("cart:updated"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <p className="text-2xl font-semibold text-[var(--color-primary)]">
          {selected ? money(selected.unitPrice) : "—"}
        </p>
        {selected?.onSale && (
          <span className="rounded-md bg-[var(--color-discount)] px-2 py-0.5 text-xs font-medium text-white">
            {t("store.product.discountBadge")}
          </span>
        )}
        {selected?.onSale && (
          <span className="text-sm text-gray-400 line-through">{money(selected.listPrice)}</span>
        )}
      </div>
      {selected && (
        <p className="text-sm text-gray-600">
          <span dir="ltr" className="font-mono text-xs text-gray-500">
            {selected.sku}
          </span>
          {" · "}
          {stockLabel}
        </p>
      )}
      {variants.length > 1 && (
        <VariantPicker
          productSlug={productSlug}
          variants={variants.map((v) => ({
            id: v.id,
            sku: v.sku,
            price: v.listPrice,
            salePrice: v.onSale ? v.unitPrice : null,
            label: v.label,
          }))}
          selectedSku={sku}
          onSelect={setSku}
        />
      )}
      <Button
        type="button"
        className="w-full rounded-2xl md:w-auto"
        loading={busy}
        disabled={!canBuy}
        onClick={() => void addToCart()}
      >
        {t("store.product.addToCart")}
      </Button>
      {message && <p className="text-sm text-gray-700">{message}</p>}
      <ProductStickyInline productName={productName} selected={selected} canBuy={!!canBuy} busy={busy} onAdd={() => void addToCart()} />
    </div>
  );
}

function ProductStickyInline({
  productName,
  selected,
  canBuy,
  busy,
  onAdd,
}: {
  productName: string;
  selected?: BuyPanelVariant;
  canBuy: boolean;
  busy: boolean;
  onAdd: () => void;
}) {
  const { t, money } = useShopI18n();
  if (!selected) return null;
  return (
    <div className="fixed inset-x-0 bottom-14 z-20 border-t border-gray-100 bg-white/95 p-3 shadow-lg backdrop-blur md:bottom-0 md:hidden">
      <div className="mx-auto flex max-w-3xl items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-xs text-gray-500">{productName}</p>
          <p className="text-base font-semibold">{money(selected.unitPrice)}</p>
        </div>
        <Button type="button" loading={busy} disabled={!canBuy} onClick={onAdd}>
          {t("store.product.addToCart")}
        </Button>
      </div>
    </div>
  );
}
