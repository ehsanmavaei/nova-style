"use client";
import { useShopI18n } from "@/hooks/use-shop-i18n";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

import { adminErrorText } from "@/lib/permissions/permission-labels";

export function ManualPhoneOrderForm() {
  const { t } = useShopI18n();

  const [phone, setPhone] = useState("");
  const [recipientName, setRecipientName] = useState("");
  const [addressLine, setAddressLine] = useState("");
  const [provinceName, setProvinceName] = useState("");
  const [cityName, setCityName] = useState("");
  const [variantId, setVariantId] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [shippingTotal, setShippingTotal] = useState("0");
  const [message, setMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
    const res = await fetch("/api/admin/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        phone,
        recipientName,
        addressLine,
        provinceName,
        cityName,
        shippingTotal: Number(shippingTotal),
        lines: [{ variantId, quantity: Number(quantity) }],
      }),
    });
    const j = (await res.json()) as { order?: { orderNumber: string }; error?: string };
    setMessage(
      res.ok
        ? t("admin.orders.manualCreated", { number: j.order?.orderNumber ?? "" })
        : adminErrorText(j, t("errors.generic")),
    );
    } finally {
      setLoading(false);
    }
  }

  return (
    <form className="max-w-md space-y-3 text-sm" onSubmit={(e) => void submit(e)}>
      <Input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder={t("auth.customer.phoneLabel")} required />
      <Input value={recipientName} onChange={(e) => setRecipientName(e.target.value)} placeholder={t("checkout.addressBook.fieldName")} required />
      <Input value={addressLine} onChange={(e) => setAddressLine(e.target.value)} placeholder={t("checkout.addressBook.fieldLine")} required />
      <Input value={provinceName} onChange={(e) => setProvinceName(e.target.value)} placeholder={t("checkout.addressBook.pickProvince")} />
      <Input value={cityName} onChange={(e) => setCityName(e.target.value)} placeholder={t("checkout.addressBook.pickCity")} />
      <Input value={variantId} onChange={(e) => setVariantId(e.target.value)} placeholder="variantId (uuid)" dir="ltr" required />
      <Input value={quantity} onChange={(e) => setQuantity(e.target.value)} placeholder={t("admin.orders.qty")} dir="ltr" />
      <Input value={shippingTotal} onChange={(e) => setShippingTotal(e.target.value)} placeholder={t("checkout.shipping")} dir="ltr" />
      <Button type="submit" loading={loading}>{t("admin.orders.manualSubmit")}</Button>
      {message && <p>{message}</p>}
    </form>
  );
}
