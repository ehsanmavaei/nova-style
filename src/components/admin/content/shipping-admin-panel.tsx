"use client";

import { useState } from "react";
import { useShopI18n } from "@/hooks/use-shop-i18n";
import { LocalizedFields } from "@/components/admin/localized-fields";
import { enFieldsFromRows } from "@/lib/admin/client-translations";
import { enPayloadIfAny } from "@/lib/admin/en-payload";
import { adminErrorText } from "@/lib/permissions/permission-labels";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Modal } from "@/components/ui/modal";
import { useToast } from "@/components/ui/toast";

type MethodRow = { id: string; name: string; isActive: boolean };
type ZoneRow = { id: string; name: string };

type Props = {
  methods: MethodRow[];
  zones: ZoneRow[];
};

export function ShippingAdminPanel({ methods, zones }: Props) {
  const { t } = useShopI18n();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState<"method" | "zone">("method");
  const [editId, setEditId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [en, setEn] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);

  async function openMethod(row: MethodRow) {
    setKind("method");
    setEditId(row.id);
    setName(row.name);
    setIsActive(row.isActive);
    setEn({});
    const res = await fetch(`/api/admin/shipping/methods/${row.id}`);
    if (res.ok) {
      const j = (await res.json()) as { item?: { translations?: Array<{ locale: string; name: string }> } };
      setEn(enFieldsFromRows(j.item?.translations, ["name"]));
    }
    setOpen(true);
  }

  async function openZone(row: ZoneRow) {
    setKind("zone");
    setEditId(row.id);
    setName(row.name);
    setEn({});
    const res = await fetch(`/api/admin/shipping/zones/${row.id}`);
    if (res.ok) {
      const j = (await res.json()) as { item?: { translations?: Array<{ locale: string; name: string }> } };
      setEn(enFieldsFromRows(j.item?.translations, ["name"]));
    }
    setOpen(true);
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!editId) return;
    setLoading(true);
    try {
      const payload = {
        name: name.trim(),
        ...(kind === "method" ? { isActive } : {}),
        ...(enPayloadIfAny(en) ? { en: enPayloadIfAny(en) } : {}),
      };
      const url =
        kind === "method" ? `/api/admin/shipping/methods/${editId}` : `/api/admin/shipping/zones/${editId}`;
      const res = await fetch(url, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        toast.show(adminErrorText((await res.json()) as { code?: string }, t("errors.generic")), "error");
        return;
      }
      toast.show(t("catalog.categories.saved"), "success");
      setOpen(false);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="grid gap-6 md:grid-cols-2">
      <Card className="space-y-2 p-4">
        <h2 className="font-semibold text-gray-900">{t("admin.shipping.methods")}</h2>
        {methods.map((row) => (
          <div key={row.id} className="flex items-center justify-between gap-2 border-b border-gray-100 py-2 last:border-0">
            <span>{row.name}</span>
            <Button type="button" variant="secondary" onClick={() => void openMethod(row)}>
              {t("catalog.products.edit")}
            </Button>
          </div>
        ))}
      </Card>
      <Card className="space-y-2 p-4">
        <h2 className="font-semibold text-gray-900">{t("admin.shipping.zones")}</h2>
        {zones.map((row) => (
          <div key={row.id} className="flex items-center justify-between gap-2 border-b border-gray-100 py-2 last:border-0">
            <span>{row.name}</span>
            <Button type="button" variant="secondary" onClick={() => void openZone(row)}>
              {t("catalog.products.edit")}
            </Button>
          </div>
        ))}
      </Card>
      <Modal open={open} onClose={() => setOpen(false)} title={t("admin.shipping.title")} closeLabel={t("checkout.addressBook.cancel")}>
        <form className="space-y-3" onSubmit={(e) => void onSubmit(e)}>
          <LocalizedFields
            fields={[{ key: "name", label: t("catalog.products.name"), faRequired: true }]}
            fa={{ name }}
            en={en}
            onFaChange={(_, v) => setName(v)}
            onEnChange={(_, v) => setEn((p) => ({ ...p, name: v }))}
          />
          {kind === "method" ? (
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} />
              {t("admin.content.homepage.visible")}
            </label>
          ) : null}
          <Button type="submit" loading={loading}>
            {t("checkout.addressBook.save")}
          </Button>
        </form>
      </Modal>
    </div>
  );
}