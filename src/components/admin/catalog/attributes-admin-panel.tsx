"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useShopI18n } from "@/hooks/use-shop-i18n";
import { LocalizedFields } from "@/components/admin/localized-fields";
import { enFieldsFromRows } from "@/lib/admin/client-translations";
import { adminErrorText } from "@/lib/permissions/permission-labels";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { useToast } from "@/components/ui/toast";

type ValueRow = { id?: string; value: string; en?: Record<string, string> };

type AttrRow = {
  id: string;
  name: string;
  slug: string;
  values: { id: string; value: string; slug: string }[];
};

type Props = { initial: AttrRow[] };

export function AttributesAdminPanel({ initial }: Props) {
  const { t } = useShopI18n();
  const router = useRouter();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [en, setEn] = useState<Record<string, string>>({});
  const [values, setValues] = useState<ValueRow[]>([{ value: "", en: {} }]);
  const [loading, setLoading] = useState(false);

  function reset() {
    setEditId(null);
    setName("");
    setSlug("");
    setEn({});
    setValues([{ value: "", en: {} }]);
  }

  async function openEdit(row: AttrRow) {
    reset();
    setEditId(row.id);
    setName(row.name);
    setSlug(row.slug);
    setOpen(true);
    try {
      const res = await fetch("/api/admin/attributes");
      const j = (await res.json()) as {
        items?: Array<{
          id: string;
          translations?: Array<{ locale: string; name: string }>;
          values: Array<{ id: string; value: string; translations?: Array<{ locale: string; value: string }> }>;
        }>;
      };
      const item = j.items?.find((a) => a.id === row.id);
      if (item) {
        setEn(enFieldsFromRows(item.translations, ["name"]));
        setValues(
          item.values.map((v) => ({
            id: v.id,
            value: v.value,
            en: enFieldsFromRows(v.translations, ["value"]),
          })),
        );
      }
    } catch {
      setValues(row.values.map((v) => ({ id: v.id, value: v.value, en: {} })));
    }
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const body = {
        name: name.trim(),
        slug: slug.trim() || undefined,
        en,
        values: values
          .filter((v) => v.value.trim())
          .map((v) => ({
            id: v.id,
            value: v.value.trim(),
            en: v.en,
          })),
      };
      const res = await fetch(editId ? `/api/admin/attributes/${editId}` : "/api/admin/attributes", {
        method: editId ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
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
    <Button type="button" onClick={() => { reset(); setOpen(true); }}>
      {t("catalog.attributes.add")}
    </Button>
    <Card className="space-y-3 p-4">
      {initial.map((a) => (
        <div key={a.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 pb-2 last:border-0">
          <span className="font-medium text-gray-900">{a.name}</span>
          <Button type="button" variant="secondary" onClick={() => void openEdit(a)}>
            {t("catalog.products.edit")}
          </Button>
        </div>
      ))}
    </Card>
    <Modal open={open} onClose={() => setOpen(false)} title={t("catalog.attributes.add")} closeLabel={t("checkout.addressBook.cancel")}>
      <form className="space-y-4" onSubmit={(e) => void onSubmit(e)}>
        <LocalizedFields
          fields={[{ key: "name", label: t("catalog.attributes.name"), faRequired: true }]}
          fa={{ name }}
          en={en}
          onFaChange={(_, v) => setName(v)}
          onEnChange={(k, v) => setEn((p) => ({ ...p, [k]: v }))}
        />
        <label className="block space-y-1" dir="ltr">
          <span className="text-sm text-gray-700">{t("catalog.attributes.slug")}</span>
          <Input value={slug} onChange={(e) => setSlug(e.target.value)} />
        </label>
        <div className="space-y-2">
          <p className="text-sm font-medium text-gray-800">{t("catalog.attributes.values")}</p>
          {values.map((v, i) => (
            <LocalizedFields
              key={v.id ?? `new-${i}`}
              fields={[{ key: "value", label: t("catalog.attributes.valueLabel"), faRequired: true }]}
              fa={{ value: v.value }}
              en={v.en ?? {}}
              onFaChange={(_, val) =>
                setValues((rows) => rows.map((r, idx) => (idx === i ? { ...r, value: val } : r)))
              }
              onEnChange={(k, val) =>
                setValues((rows) =>
                  rows.map((r, idx) => (idx === i ? { ...r, en: { ...(r.en ?? {}), [k]: val } } : r)),
                )
              }
            />
          ))}
          <Button type="button" variant="secondary" onClick={() => setValues((rows) => [...rows, { value: "", en: {} }])}>
            +
          </Button>
        </div>
        <Button type="submit" loading={loading}>
          {t("checkout.addressBook.save")}
        </Button>
      </form>
    </Modal>
  </div>
  );
}