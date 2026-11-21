"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "@/i18n/navigation";
import { CustomerLoginForm } from "@/components/shop/customer-login-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatToman } from "@/lib/money/format-price";
import { t } from "@/lib/i18n";
import { CartCouponBox } from "./cart-coupon-box";

type Step = "phone" | "address" | "shipping" | "review";

type Province = { id: string; name: string };
type City = { id: string; name: string };
type Address = {
  id: string;
  title: string;
  recipientName: string;
  phone: string;
  line: string;
  postalCode: string | null;
  isDefault: boolean;
  province: Province;
  city: City;
  provinceId: string;
  cityId: string;
};

type ShippingOpt = { methodId: string; methodName: string; cost: number };
type Quote = {
  subtotal: number;
  discountTotal: number;
  shippingTotal: number;
  grandTotal: number;
  shippingOptions: ShippingOpt[];
  items: { productName: string; quantity: number; unitPrice: number; lineTotal: number }[];
};

const steps: Step[] = ["phone", "address", "shipping", "review"];

export function CheckoutWizard() {
  const router = useRouter();
  const [step, setStep] = useState<Step>("phone");
  const [loggedIn, setLoggedIn] = useState<boolean | null>(null);
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [addressId, setAddressId] = useState("");
  const [shippingMethodId, setShippingMethodId] = useState("");
  const [quote, setQuote] = useState<Quote | null>(null);
  const [quoteError, setQuoteError] = useState<string | null>(null);
  const [placeError, setPlaceError] = useState<string | null>(null);
  const [placing, setPlacing] = useState(false);
  const idempotencyRef = useRef<string>(crypto.randomUUID());

  const [provinces, setProvinces] = useState<Province[]>([]);
  const [cities, setCities] = useState<City[]>([]);
  const [editing, setEditing] = useState<"new" | string | null>(null);
  const [form, setForm] = useState({
    title: "",
    recipientName: "",
    phone: "",
    provinceId: "",
    cityId: "",
    line: "",
    postalCode: "",
  });
  const [addrSaveError, setAddrSaveError] = useState<string | null>(null);
  const [addrSaving, setAddrSaving] = useState(false);

  const [cartCoupon, setCartCoupon] = useState<{
    couponCode: string | null;
    discountTotal: number;
    couponError: string | null;
  }>({ couponCode: null, discountTotal: 0, couponError: null });

  const stepIndex = steps.indexOf(step);

  const loadMe = useCallback(async () => {
    const me = await fetch("/api/auth/me");
    if (!me.ok) {
      setLoggedIn(false);
      setStep("phone");
      return;
    }
    const body = (await me.json()) as { user?: unknown };
    const ok = Boolean(body.user);
    setLoggedIn(ok);
    if (ok) {
      setStep((s) => (s === "phone" ? "address" : s));
      await loadAddresses();
      await loadCartMeta();
    }
  }, []);

  async function loadCartMeta() {
    const res = await fetch("/api/cart");
    if (!res.ok) return;
    const j = (await res.json()) as {
      couponCode?: string | null;
      discountTotal?: number;
      couponError?: string | null;
    };
    setCartCoupon({
      couponCode: j.couponCode ?? null,
      discountTotal: j.discountTotal ?? 0,
      couponError: j.couponError ?? null,
    });
  }

  async function loadAddresses() {
    const res = await fetch("/api/account/addresses");
    if (!res.ok) return;
    const j = (await res.json()) as { items: Address[] };
    setAddresses(j.items);
    const def = j.items.find((a) => a.isDefault) ?? j.items[0];
    if (def) setAddressId(def.id);
  }

  async function loadQuote(addrId: string, methodId?: string) {
    setQuoteError(null);
    const res = await fetch("/api/checkout/quote", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ addressId: addrId, shippingMethodId: methodId || undefined }),
    });
    const j = (await res.json()) as Quote & { error?: string };
    if (!res.ok) {
      setQuote(null);
      setQuoteError(j.error ?? t("errors.generic"));
      return;
    }
    setQuote(j);
    setShippingMethodId(j.shippingOptions[0]?.methodId ?? methodId ?? "");
  }

  useEffect(() => {
    void loadMe();
  }, [loadMe]);

  useEffect(() => {
    void fetch("/api/geo/provinces")
      .then((r) => r.json())
      .then((j: { items: Province[] }) => setProvinces(j.items));
  }, []);

  useEffect(() => {
    if (!form.provinceId) {
      setCities([]);
      return;
    }
    void fetch(`/api/geo/cities?provinceId=${encodeURIComponent(form.provinceId)}`)
      .then((r) => r.json())
      .then((j: { items: City[] }) => setCities(j.items));
  }, [form.provinceId]);

  useEffect(() => {
    if (addressId && (step === "shipping" || step === "review")) {
      void loadQuote(addressId, shippingMethodId || undefined);
    }
  }, [addressId, step, shippingMethodId]);

  function openNewAddress() {
    setEditing("new");
    setForm({
      title: t("checkout.addressBook.homeTitle"),
      recipientName: "",
      phone: "",
      provinceId: provinces[0]?.id ?? "",
      cityId: "",
      line: "",
      postalCode: "",
    });
  }

  function openEditAddress(a: Address) {
    setEditing(a.id);
    setForm({
      title: a.title,
      recipientName: a.recipientName,
      phone: a.phone,
      provinceId: a.provinceId,
      cityId: a.cityId,
      line: a.line,
      postalCode: a.postalCode ?? "",
    });
  }

  async function saveAddress() {
    setAddrSaveError(null);
    setAddrSaving(true);
    try {
      const payload = { ...form, postalCode: form.postalCode || undefined };
      const isNew = editing === "new";
      const res = await fetch(isNew ? "/api/account/addresses" : `/api/account/addresses/${editing}`, {
        method: isNew ? "POST" : "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const j = (await res.json()) as { error?: string };
      if (!res.ok) {
        setAddrSaveError(j.error ?? t("errors.generic"));
        return;
      }
      setEditing(null);
      await loadAddresses();
    } finally {
      setAddrSaving(false);
    }
  }

  async function deleteAddress(id: string) {
    if (!confirm(t("checkout.addressBook.confirmDelete"))) return;
    await fetch(`/api/account/addresses/${id}`, { method: "DELETE" });
    await loadAddresses();
  }

  async function setDefaultAddress(id: string) {
    await fetch(`/api/account/addresses/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isDefault: true }),
    });
    await loadAddresses();
  }

  async function placeOrder() {
    if (!quote || !addressId || !shippingMethodId) return;
    setPlacing(true);
    setPlaceError(null);
    try {
    const res = await fetch("/api/checkout", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Idempotency-Key": idempotencyRef.current,
      },
      body: JSON.stringify({
        addressId,
        shippingMethodId,
        expectedGrandTotal: quote.grandTotal,
      }),
    });
    const j = (await res.json()) as { error?: string; order?: { orderId: string; orderNumber: string; reused?: boolean } };
    if (!res.ok) {
      setPlaceError(j.error ?? t("errors.generic"));
      if (res.status === 409) {
        void loadQuote(addressId, shippingMethodId);
      }
      setPlacing(false);
      return;
    }
    const pay = await fetch("/api/payments/start", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderId: j.order?.orderId }),
    });
    const pj = (await pay.json()) as { paymentUrl?: string; error?: string };
    if (pay.ok && pj.paymentUrl) {
      window.location.href = pj.paymentUrl;
      return;
    }
    setPlacing(false);
    router.push(
      `/checkout/success?number=${encodeURIComponent(j.order?.orderNumber ?? "")}&orderId=${encodeURIComponent(j.order?.orderId ?? "")}`,
    );
    } catch {
      setPlacing(false);
    }
  }

  const stepLabels = useMemo(
    () => [
      t("checkout.steps.phone"),
      t("checkout.steps.address"),
      t("checkout.steps.shipping"),
      t("checkout.steps.review"),
    ],
    [],
  );

  return (
    <div className="space-y-6">
      <ol className="flex flex-wrap gap-2 text-xs text-gray-600" aria-label={t("checkout.steps.label")}>
        {stepLabels.map((label, i) => (
          <li
            key={label}
            className={`rounded-xl px-3 py-1.5 ${i === stepIndex ? "bg-[var(--color-primary)] text-white" : i < stepIndex ? "bg-[var(--surface-muted)] text-gray-800" : "bg-white text-gray-500 ring-1 ring-gray-100"}`}
          >
            {label}
          </li>
        ))}
      </ol>

      {step === "phone" && loggedIn === false && (
        <CustomerLoginForm onVerified={() => void loadMe()} />
      )}
      {step === "phone" && loggedIn === null ? (
        <div className="space-y-3" role="status" aria-live="polite">
          <p className="sr-only">{t("errors.loading")}</p>
          <div className="h-6 w-48 animate-pulse rounded-xl bg-[var(--surface-muted)]" />
          <div className="h-11 w-full animate-pulse rounded-xl bg-[var(--surface-muted)]" />
        </div>
      ) : null}

      {step === "address" && loggedIn && (
        <div className="space-y-4">
          <CartCouponBox
            {...cartCoupon}
            onChange={() => {
              void loadCartMeta();
              if (addressId) void loadQuote(addressId, shippingMethodId || undefined);
            }}
          />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-semibold">{t("checkout.addressBook.title")}</h2>
            <Button type="button" variant="secondary" className="min-h-9 px-3 py-1 text-xs" onClick={openNewAddress}>
              {t("checkout.addAddress")}
            </Button>
          </div>
          <ul className="space-y-2">
            {addresses.map((a) => (
              <li
                key={a.id}
                className={`rounded-md border p-3 text-sm ${addressId === a.id ? "border-[var(--color-primary)]" : "border-gray-100"}`}
              >
                <label className="flex cursor-pointer gap-2">
                  <input
                    type="radio"
                    name="address"
                    checked={addressId === a.id}
                    onChange={() => setAddressId(a.id)}
                  />
                  <span>
                    <strong>{a.title}</strong> — {a.recipientName}
                    <br />
                    {a.province.name}، {a.city.name} — {a.line}
                    {a.isDefault ? (
                      <span className="me-2 text-xs text-green-700"> ({t("checkout.addressBook.default")})</span>
                    ) : null}
                  </span>
                </label>
                <div className="mt-2 flex flex-wrap gap-2">
                  <Button type="button" className="min-h-9 px-3 py-1 text-xs" variant="secondary" onClick={() => openEditAddress(a)}>
                    {t("checkout.addressBook.edit")}
                  </Button>
                  {!a.isDefault && (
                    <Button type="button" className="min-h-9 px-3 py-1 text-xs" variant="secondary" onClick={() => void setDefaultAddress(a.id)}>
                      {t("checkout.addressBook.makeDefault")}
                    </Button>
                  )}
                  <Button type="button" className="min-h-9 px-3 py-1 text-xs" variant="secondary" onClick={() => void deleteAddress(a.id)}>
                    {t("checkout.addressBook.delete")}
                  </Button>
                </div>
              </li>
            ))}
          </ul>
          {editing && (
            <div className="space-y-2 rounded-md border border-gray-100 bg-gray-50 p-4 text-sm">
              <Input
                placeholder={t("checkout.addressBook.fieldTitle")}
                value={form.title}
                onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
              />
              <Input
                placeholder={t("checkout.addressBook.fieldName")}
                value={form.recipientName}
                onChange={(e) => setForm((f) => ({ ...f, recipientName: e.target.value }))}
              />
              <Input
                dir="ltr"
                placeholder={t("auth.customer.phoneLabel")}
                value={form.phone}
                onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
              />
              <select
                className="w-full rounded-md border border-gray-200 px-2 py-2"
                value={form.provinceId}
                onChange={(e) => setForm((f) => ({ ...f, provinceId: e.target.value, cityId: "" }))}
              >
                <option value="">{t("checkout.addressBook.pickProvince")}</option>
                {provinces.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
              <select
                className="w-full rounded-md border border-gray-200 px-2 py-2"
                value={form.cityId}
                onChange={(e) => setForm((f) => ({ ...f, cityId: e.target.value }))}
              >
                <option value="">{t("checkout.addressBook.pickCity")}</option>
                {cities.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
              <Input
                placeholder={t("checkout.addressBook.fieldLine")}
                value={form.line}
                onChange={(e) => setForm((f) => ({ ...f, line: e.target.value }))}
              />
              <Input
                dir="ltr"
                placeholder={t("checkout.addressBook.fieldPostal")}
                value={form.postalCode}
                onChange={(e) => setForm((f) => ({ ...f, postalCode: e.target.value }))}
              />
              {addrSaveError && <p className="text-red-600">{addrSaveError}</p>}
              <div className="flex gap-2">
                <Button type="button" loading={addrSaving} onClick={() => void saveAddress()}>
                  {t("checkout.addressBook.save")}
                </Button>
                <Button type="button" variant="secondary" onClick={() => setEditing(null)}>
                  {t("checkout.addressBook.cancel")}
                </Button>
              </div>
            </div>
          )}
          <Button
            type="button"
            className="w-full"
            disabled={!addressId || !addresses.length}
            onClick={() => setStep("shipping")}
          >
            {t("checkout.continue")}
          </Button>
        </div>
      )}

      {step === "shipping" && quote && (
        <div className="space-y-3 text-sm">
          {quoteError && <p className="text-red-600">{quoteError}</p>}
          <fieldset className="space-y-2">
            <legend className="font-semibold">{t("checkout.shipping")}</legend>
            {quote.shippingOptions.map((o) => (
              <label key={o.methodId} className="flex items-center gap-2 rounded-md border border-gray-100 p-3">
                <input
                  type="radio"
                  name="ship"
                  checked={shippingMethodId === o.methodId}
                  onChange={() => {
                    setShippingMethodId(o.methodId);
                    void loadQuote(addressId, o.methodId);
                  }}
                />
                <span className="flex-1">{o.methodName}</span>
                <span>{o.cost === 0 ? t("checkout.freeShipping") : formatToman(o.cost)}</span>
              </label>
            ))}
          </fieldset>
          <div className="flex gap-2">
            <Button type="button" variant="secondary" onClick={() => setStep("address")}>
              {t("checkout.back")}
            </Button>
            <Button type="button" className="flex-1" disabled={!shippingMethodId} onClick={() => setStep("review")}>
              {t("checkout.continue")}
            </Button>
          </div>
        </div>
      )}

      {step === "review" && quote && (
        <div className="space-y-3 text-sm">
          <ul className="divide-y divide-gray-100 rounded-md border border-gray-100">
            {quote.items.map((item, idx) => (
              <li key={idx} className="flex justify-between p-3">
                <span>
                  {item.productName} × {item.quantity}
                </span>
                <span>{formatToman(item.lineTotal)}</span>
              </li>
            ))}
          </ul>
          <dl className="space-y-1">
            <div className="flex justify-between">
              <dt>{t("cart.subtotal")}</dt>
              <dd>{formatToman(quote.subtotal)}</dd>
            </div>
            {quote.discountTotal > 0 && (
              <div className="flex justify-between text-green-700">
                <dt>{t("coupon.discount")}</dt>
                <dd>−{formatToman(quote.discountTotal)}</dd>
              </div>
            )}
            <div className="flex justify-between">
              <dt>{t("checkout.shipping")}</dt>
              <dd>{quote.shippingTotal === 0 ? t("checkout.freeShipping") : formatToman(quote.shippingTotal)}</dd>
            </div>
            <div className="flex justify-between text-base font-bold">
              <dt>{t("checkout.grandTotal")}</dt>
              <dd>{formatToman(quote.grandTotal)}</dd>
            </div>
          </dl>
          <p className="text-xs text-gray-500">{t("checkout.reservationHint")}</p>
          {placeError && <p className="text-red-600">{placeError}</p>}
          <div className="flex gap-2">
            <Button type="button" variant="secondary" onClick={() => setStep("shipping")}>
              {t("checkout.back")}
            </Button>
            <Button type="button" className="flex-1" loading={placing} onClick={() => void placeOrder()}>
              {t("checkout.placeOrder")}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
