"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { t } from "@/lib/i18n";

type Banner = {
  id: string;
  title: string;
  imageKey: string;
  link: string | null;
  placement: string;
  isActive: boolean;
  sortOrder: number;
};

export function AdminBannersForm() {
  const [items, setItems] = useState<Banner[]>([]);
  const [title, setTitle] = useState("");
  const [imageKey, setImageKey] = useState("");
  const [link, setLink] = useState("");
  const [placement, setPlacement] = useState("HERO");
  const [saving, setSaving] = useState(false);

  async function load() {
    const res = await fetch("/api/admin/banners");
    const j = (await res.json()) as { items?: Banner[] };
    setItems(j.items ?? []);
  }

  useEffect(() => {
    void load();
  }, []);

  async function create(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
    await fetch("/api/admin/banners", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title, imageKey, link: link || undefined, placement }),
    });
    setTitle("");
    setImageKey("");
    setLink("");
    await load();
    } finally {
      setSaving(false);
    }
  }

  async function remove(id: string) {
    await fetch(`/api/admin/banners/${id}`, { method: "DELETE" });
    await load();
  }

  return (
    <div className="space-y-4 text-sm">
      <form onSubmit={(e) => void create(e)} className="grid max-w-lg gap-2 sm:grid-cols-2">
        <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder={t("admin.content.banners.fieldTitle")} required />
        <Input value={imageKey} onChange={(e) => setImageKey(e.target.value)} placeholder={t("admin.content.banners.fieldImage")} required />
        <Input value={link} onChange={(e) => setLink(e.target.value)} placeholder={t("admin.content.banners.fieldLink")} />
        <select value={placement} onChange={(e) => setPlacement(e.target.value)} className="rounded border border-gray-300 px-3 py-2">
          <option value="HERO">HERO</option>
          <option value="MID">MID</option>
        </select>
        <Button type="submit" className="sm:col-span-2" loading={saving}>
          {t("admin.content.banners.add")}
        </Button>
      </form>
      <ul className="space-y-2">
        {items.map((b) => (
          <li key={b.id} className="flex flex-wrap items-center justify-between gap-2 rounded border border-gray-200 bg-white p-2">
            <span>
              {b.title} ({b.placement}) — {b.imageKey}
            </span>
            <Button type="button" variant="secondary" onClick={() => void remove(b.id)}>
              {t("admin.content.banners.delete")}
            </Button>
          </li>
        ))}
      </ul>
    </div>
  );
}
