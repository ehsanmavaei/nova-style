"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useShopI18n } from "@/hooks/use-shop-i18n";
import { LocalizedFields } from "@/components/admin/localized-fields";
import { adminErrorText } from "@/lib/permissions/permission-labels";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { enPayloadIfAny } from "@/lib/admin/en-payload";
import { useToast } from "@/components/ui/toast";

type TagRow = { id: string; name: string; slug: string };

export function TagsAdminPanel({ initial }: { initial: TagRow[] }) {
  const { t } = useShopI18n();
  const router = useRouter();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [en, setEn] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);

  async function openEdit(row: TagRow) {
    setEditId(row.id);
    setName(row.name);
    setSlug(row.slug);
    setEn({});
    const res = await fetch(`/api/admin/tags/${row.id}`);
    if (res.ok) {
      const j = (await res.json()) as { item?: { translations?: Array<{ locale: string; name: string }> } };
      const tr = j.item?.translations?.find((x) => x.locale === "en");
      if (tr) setEn({ name: tr.name });
    }
    setOpen(true);
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const body = {
        name: name.trim(),
        slug: slug.trim() || undefined,
        ...(enPayloadIfAny(en) ? { en: enPayloadIfAny(en) } : {}),
      };
      const res = await fetch(editId ? `/api/admin/tags/${editId}` : "/api/admin/tags", {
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
      <Button type="button" onClick={() => { setEditId(null); setName(""); setSlug(""); setEn({}); setOpen(true); }}>
        {t("admin.tags.add", { defaultValue: "Add tag" })}
      </Button>
      <Card className="divide-y divide-gray-100 p-0">
        {initial.map((tag) => (
          <div key={tag.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
            <span>{tag.name}</span>
            <Button type="button" variant="secondary" onClick={() => void openEdit(tag)}>
              {t("catalog.products.edit")}
            </Button>
          </div>
        ))}
      </Card>
      <Modal open={open} onClose={() => setOpen(false)} title={t("admin.tags.title", { defaultValue: "Tags" })} closeLabel={t("checkout.addressBook.cancel")}>
        <form className="space-y-3" onSubmit={(e) => void onSubmit(e)}>
          <LocalizedFields
            fields={[{ key: "name", label: t("catalog.products.name"), faRequired: true }]}
            fa={{ name }}
            en={en}
            onFaChange={(_, v) => setName(v)}
            onEnChange={(k, v) => setEn((p) => ({ ...p, [k]: v }))}
          />
          <label className="block space-y-1" dir="ltr">
            <span className="text-sm text-gray-700">{t("catalog.products.slug")}</span>
            <Input value={slug} onChange={(e) => setSlug(e.target.value)} />
          </label>
          <Button type="submit" loading={loading}>{t("checkout.addressBook.save")}</Button>
        </form>
      </Modal>
    </div>
  );
}