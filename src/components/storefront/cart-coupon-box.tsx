"use client";

import { useShopI18n } from "@/hooks/use-shop-i18n";
import { useState } from "react";
import { couponErrorMessage } from "@/lib/i18n/storefront-error-codes";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type Props = {
  couponCode: string | null;
  discountTotal: number;
  couponError: string | null;
  onChange?: () => void;
};

export function CartCouponBox({ couponCode, discountTotal, couponError, onChange }: Props) {
  const { t, money } = useShopI18n();
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function apply() {
    setLoading(true);
    setError(null);
    const res = await fetch("/api/cart/coupon", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code }),
    });
    const j = (await res.json()) as { error?: string };
    setLoading(false);
    if (!res.ok) {
      setError(j.error ?? t("errors.generic"));
      return;
    }
    setCode("");
    onChange?.();
  }

  async function remove() {
    setLoading(true);
    await fetch("/api/cart/coupon", { method: "DELETE" });
    setLoading(false);
    onChange?.();
  }

  return (
    <div className="space-y-2 rounded-[var(--radius)] border border-gray-100 bg-white p-4 text-sm">
      <p className="font-medium">{t("coupon.title")}</p>
      {couponCode ? (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span dir="ltr">{couponCode}</span>
          <span className="text-green-700">−{money(discountTotal)}</span>
          <Button type="button" variant="secondary" className="min-h-9 px-3 py-1 text-xs" loading={loading} onClick={() => void remove()}>
            {t("coupon.remove")}
          </Button>
        </div>
      ) : (
        <div className="flex flex-wrap gap-2">
          <Input
            className="min-w-[8rem] flex-1"
            placeholder={t("coupon.placeholder")}
            value={code}
            onChange={(e) => setCode(e.target.value)}
            dir="ltr"
          />
          <Button type="button" loading={loading} disabled={code.trim().length < 2} onClick={() => void apply()}>
            {t("coupon.apply")}
          </Button>
        </div>
      )}
      {error && <p className="text-xs text-red-600">{error}</p>}
      {!error && couponError && (
        <p className="text-xs text-red-600">{couponErrorMessage(couponError)}</p>
      )}
    </div>
  );
}
