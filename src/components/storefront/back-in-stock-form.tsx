"use client";

import { useShopI18n } from "@/hooks/use-shop-i18n";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function BackInStockForm({ variantId }: { variantId: string }) {
  const { t } = useShopI18n();
  const [phone, setPhone] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMessage(null);
    try {
      const res = await fetch(`/api/storefront/variants/${variantId}/back-in-stock`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone }),
      });
      const j = (await res.json()) as { error?: string };
      if (!res.ok) {
        setMessage(j.error ?? t("errors.generic"));
        return;
      }
      setMessage(t("reviews.backInStock.subscribed"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={(e) => void submit(e)} className="space-y-2 rounded border border-gray-200 p-3 text-sm">
      <p className="font-medium">{t("reviews.backInStock.title")}</p>
      <Input
        value={phone}
        onChange={(e) => setPhone(e.target.value)}
        placeholder={t("auth.customer.phonePlaceholder")}
        dir="ltr"
        required
      />
      <Button type="submit" loading={busy}>
        {t("reviews.backInStock.submit")}
      </Button>
      {message && <p className="text-green-700">{message}</p>}
    </form>
  );
}
