"use client";

import { formatToman } from "@/lib/money/format-price";
import { t } from "@/lib/i18n";
import { Button } from "@/components/ui/button";

type Props = {
  price: number;
  productName: string;
};

export function ProductStickyBar({ price, productName }: Props) {
  return (
    <div className="fixed inset-x-0 bottom-14 z-20 border-t border-gray-200 bg-white/95 p-3 shadow-md md:bottom-0 md:hidden">
      <div className="mx-auto flex max-w-3xl items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-xs text-gray-500">{productName}</p>
          <p className="text-base font-semibold">{formatToman(price)}</p>
        </div>
        <Button type="button" disabled title={t("store.product.cartSoon")}>
          {t("store.product.addToCart")}
        </Button>
      </div>
    </div>
  );
}
