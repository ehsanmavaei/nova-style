"use client";

import { useShopI18n } from "@/hooks/use-shop-i18n";
import { useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { useState } from "react";

export function CheckoutSuccessActions() {
  const { t } = useShopI18n();
  const sp = useSearchParams();
  const orderId = sp.get("orderId");
  const paid = sp.get("paid");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  if (paid === "1" || !orderId) return null;

  async function retryPay() {
    setLoading(true);
    setError(null);
    const res = await fetch("/api/payments/start", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderId }),
    });
    const j = (await res.json()) as { paymentUrl?: string; error?: string };
    setLoading(false);
    if (!res.ok || !j.paymentUrl) {
      setError(j.error ?? t("payment.errors.startFailed"));
      return;
    }
    window.location.href = j.paymentUrl;
  }

  return (
    <div className="space-y-2">
      <Button type="button" data-testid="checkout-retry-pay" loading={loading} onClick={() => void retryPay()}>
        {t("payment.retry")}
      </Button>
      {error && <p className="text-sm text-red-600">{error}</p>}
    </div>
  );
}
