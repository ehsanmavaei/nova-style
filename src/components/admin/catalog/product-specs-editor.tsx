"use client";

import { useCallback, useEffect, useState } from "react";
import { useShopI18n } from "@/hooks/use-shop-i18n";
import { LocalizedFields } from "@/components/admin/localized-fields";
import { enFieldsFromRows } from "@/lib/admin/client-translations";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { enPayloadIfAny } from "@/lib/admin/en-payload";
import { adminErrorText } from "@/lib/permissions/permission-labels";

type SpecRow = {
  id: string;
  name: string;
  value: string;
  en: Record<string, string>;
};

export function ProductSpecsEditor({ productId }: { productId: string }) {
  const { t } = useShopI18n();
  const toast = useToast();
  const [rows, setRows] = useState<SpecRow[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/products/${productId}/specs`);
      const j = (await res.json()) as {
        items?: Array<{
          id: string;
          name: string;
          value: string;
          translations?: Array<{ locale: string; name: string; value: string }>;
        }>;
      };
      setRows(
        (j.items ?? []).map((s) => ({
          id: s.id,
          name: s.name,
          value: s.value,
          en: enFieldsFromRows(s.translations, ["name", "value"]),
        })),
      );
    } finally {
      setLoading(false);
    }
  }, [productId]);

  useEffect(() => {
    void load();
  }, [load]);

  async function saveRow(row: SpecRow) {
    const res = await fetch(`/api/admin/products/${productId}/specs/${row.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: row.name,
        value: row.value,
        ...(enPayloadIfAny(row.en) ? { en: enPayloadIfAny(row.en) } : {}),
      }),
    });
    if (!res.ok) {
      toast.show(adminErrorText((await res.json()) as { code?: string }, t("errors.generic")), "error");
      return;
    }
    toast.show(t("catalog.products.saved"), "success");
    await load();
  }

  async function addRow() {
    const res = await fetch(`/api/admin/products/${productId}/specs`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: t("catalog.attributes.name"), value: "-", en: {} }),
    });
    if (res.ok) await load();
  }

  if (loading) return <p className="text-sm text-gray-600">{t("errors.loading")}</p>;

  return (
    <div className="space-y-4">
      {rows.map((row, i) => (
        <div key={row.id} className="rounded-xl border border-gray-200 p-3">
          <LocalizedFields
            fields={[
              { key: "name", label: t("catalog.attributes.name"), faRequired: true },
              { key: "value", label: t("catalog.attributes.valueLabel"), faRequired: true },
            ]}
            fa={{ name: row.name, value: row.value }}
            en={row.en}
            onFaChange={(k, v) =>
              setRows((prev) => prev.map((r, idx) => (idx === i ? { ...r, [k]: v } : r)))
            }
            onEnChange={(k, v) =>
              setRows((prev) =>
                prev.map((r, idx) => (idx === i ? { ...r, en: { ...r.en, [k]: v } } : r)),
              )
            }
          />
          <Button type="button" className="mt-2" onClick={() => void saveRow(row)}>
            {t("checkout.addressBook.save")}
          </Button>
        </div>
      ))}
      <Button type="button" variant="secondary" onClick={() => void addRow()}>
        +
      </Button>
    </div>
  );
}