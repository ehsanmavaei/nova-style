"use client";

import { useShopI18n } from "@/hooks/use-shop-i18n";
import { useCallback, useEffect, useState } from "react";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { SkeletonTextLines } from "@/components/ui/skeletons";

type Address = {
  id: string;
  title: string;
  recipientName: string;
  phone: string;
  line: string;
  isDefault: boolean;
  province: { name: string };
  city: { name: string };
};

export function AccountAddressList() {
  const { t } = useShopI18n();
  const [items, setItems] = useState<Address[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/account/addresses");
      const j = (await res.json()) as { items?: Address[] };
      setItems(j.items ?? []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function makeDefault(id: string) {
    await fetch(`/api/account/addresses/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isDefault: true }),
    });
    await load();
  }

  async function remove(id: string) {
    if (!confirm(t("checkout.addressBook.confirmDelete"))) return;
    await fetch(`/api/account/addresses/${id}`, { method: "DELETE" });
    await load();
  }

  if (loading && items.length === 0) {
    return (
      <div role="status" aria-live="polite">
        <span className="sr-only">{t("errors.loading")}</span>
        <SkeletonTextLines lines={5} />
      </div>
    );
  }
  if (items.length === 0) {
    return (
      <p className="text-sm text-gray-600">
        {t("checkout.noAddress")}{" "}
        <Link href="/checkout" className="text-[var(--color-primary)] underline">
          {t("checkout.addAddress")}
        </Link>
      </p>
    );
  }

  return (
    <ul className="space-y-3 text-sm">
      {items.map((a) => (
        <li key={a.id} className="rounded border border-gray-200 p-3">
          <p className="font-medium">
            {a.title}
            {a.isDefault && <span className="ms-2 text-xs text-green-700">({t("checkout.addressBook.default")})</span>}
          </p>
          <p>
            {a.recipientName} — {a.province.name}, {a.city.name}
          </p>
          <p className="text-gray-700">{a.line}</p>
          <p dir="ltr">{a.phone}</p>
          <div className="mt-2 flex gap-2">
            {!a.isDefault && (
              <Button type="button" variant="secondary" onClick={() => void makeDefault(a.id)}>
                {t("checkout.addressBook.makeDefault")}
              </Button>
            )}
            <Button type="button" variant="secondary" onClick={() => void remove(a.id)}>
              {t("checkout.addressBook.delete")}
            </Button>
          </div>
        </li>
      ))}
    </ul>
  );
}
