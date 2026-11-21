"use client";

import { Link } from "@/i18n/navigation";
import { useRouter } from "@/i18n/navigation";
import { useEffect, useState } from "react";
import { formatToman } from "@/lib/money/format-price";
import { t } from "@/lib/i18n";
import { Button } from "@/components/ui/button";

type Address = {
  id: string;
  title: string;
  line: string;
  province: { name: string };
  city: { name: string };
};

export function CheckoutForm() {
  const router = useRouter();
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [addressId, setAddressId] = useState("");
  const [quote, setQuote] = useState<{ grandTotal: number; subtotal: number; shippingTotal: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loggedIn, setLoggedIn] = useState<boolean | null>(null);

  useEffect(() => {
    void (async () => {
      const me = await fetch("/api/auth/me");
      if (!me.ok) {
        setLoggedIn(false);
        return;
      }
      const body = (await me.json()) as { user?: unknown };
      setLoggedIn(Boolean(body.user));
      if (!body.user) return;
      const res = await fetch("/api/account/addresses");
      if (!res.ok) return;
      const j = (await res.json()) as { items: Address[] };
      setAddresses(j.items);
      if (j.items[0]) setAddressId(j.items[0].id);
    })();
  }, []);

  useEffect(() => {
    if (!addressId) return;
    void fetch("/api/checkout/quote", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ addressId }),
    })
      .then((r) => r.json())
      .then((j) => setQuote(j))
      .catch(() => setQuote(null));
  }, [addressId]);

  async function placeOrder() {
    setError(null);
    const res = await fetch("/api/checkout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ addressId }),
    });
    const j = (await res.json()) as { error?: string; order?: { orderNumber: string } };
    if (!res.ok) {
      setError(j.error ?? t("errors.generic"));
      return;
    }
    router.push(`/checkout/success?number=${encodeURIComponent(j.order?.orderNumber ?? "")}`);
  }

  if (loggedIn === false) {
    return (
      <div className="space-y-3 rounded-[var(--radius)] border border-amber-100 bg-amber-50 p-4 text-sm">
        <p>{t("checkout.errors.loginRequired")}</p>
        <Link href="/login?next=/checkout" className="text-[var(--color-primary)] underline">
          {t("home.ctaLogin")}
        </Link>
      </div>
    );
  }

  if (!addresses.length) {
    return (
      <p className="text-sm text-gray-600">
        {t("checkout.noAddress")}{" "}
        <Link href="/account/addresses" className="text-[var(--color-primary)] underline">
          {t("checkout.addAddress")}
        </Link>
      </p>
    );
  }

  return (
    <div className="space-y-4">
      <label className="block space-y-1 text-sm">
        <span>{t("checkout.address")}</span>
        <select
          className="w-full rounded-md border border-gray-200 px-2 py-2"
          value={addressId}
          onChange={(e) => setAddressId(e.target.value)}
        >
          {addresses.map((a) => (
            <option key={a.id} value={a.id}>
              {a.title} — {a.province.name}، {a.city.name}
            </option>
          ))}
        </select>
      </label>
      {quote && (
        <dl className="space-y-1 text-sm">
          <div className="flex justify-between">
            <dt>{t("cart.subtotal")}</dt>
            <dd>{formatToman(quote.subtotal)}</dd>
          </div>
          <div className="flex justify-between">
            <dt>{t("checkout.shipping")}</dt>
            <dd>{formatToman(quote.shippingTotal)}</dd>
          </div>
          <div className="flex justify-between font-semibold">
            <dt>{t("checkout.grandTotal")}</dt>
            <dd>{formatToman(quote.grandTotal)}</dd>
          </div>
        </dl>
      )}
      <Button type="button" className="w-full" onClick={() => void placeOrder()}>
        {t("checkout.placeOrder")}
      </Button>
      {error && <p className="text-sm text-red-600">{error}</p>}
      <p className="text-xs text-gray-500">{t("checkout.reservationHint")}</p>
    </div>
  );
}
