"use client";

import { DiscountKind } from "@prisma/client";
import { useRouter } from "next/navigation";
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

type DiscountRow = {
  id: string;
  name: string;
  code: string | null;
  kind: DiscountKind;
  value: number;
  isActive: boolean;
};

export function DiscountsAdminPanel({ initial }: { initial: DiscountRow[] }) {
  const { t } = useShopI18n();
  const router = useRouter();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [en, setEn] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);

  async function openEdit(row: DiscountRow) {
    setEditId(row.id);
    setName(row.name);
    setIsActive(row.isActive);
    setEn({});
    const res = await fetch(`/api/admin/discounts/${row.id}`);
    if (res.ok) {
      const j = (await res.json()) as {
        item?: { translations?: Array<{ locale: string; name: string }> };
      };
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
        isActive,
        ...(enPayloadIfAny(en) ? { en: enPayloadIfAny(en) } : {}),
      };
      const res = await fetch(`/api/admin/discounts/${editId}`, {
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
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-4">
      <Card className="divide-y divide-gray-100 p-0">
        {initial.map((row) => (
          <div key={row.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
            <div>
              <span className="font-medium">{row.name}</span>
              {row.code ? (
                <span className="ms-2 text-xs text-gray-500" dir="ltr">
                  {row.code}
                </span>
              ) : null}
            </div>
            <Button type="button" variant="secondary" onClick={() => void openEdit(row)}>
              {t("admin.discounts.editName")}
            </Button>
          </div>
        ))}
      </Card>
      <Modal open={open} onClose={() => setOpen(false)} title={t("admin.discounts.title")} closeLabel={t("checkout.addressBook.cancel")}>
        <form className="space-y-3" onSubmit={(e) => void onSubmit(e)}>
          <LocalizedFields
            fields={[{ key: "name", label: t("catalog.products.name"), faRequired: true }]}
            fa={{ name }}
            en={en}
            onFaChange={(_, v) => setName(v)}
            onEnChange={(_, v) => setEn((p) => ({ ...p, name: v }))}
          />
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} />
            {t("admin.content.homepage.visible")}
          </label>
          <Button type="submit" loading={loading}>
            {t("checkout.addressBook.save")}
          </Button>
        </form>
      </Modal>
    </div>
  );
}