"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { t } from "@/lib/i18n";

type Section = {
  id: string;
  type: string;
  sortOrder: number;
  isVisible: boolean;
};

export function AdminHomepageSections() {
  const [items, setItems] = useState<Section[]>([]);
  const [message, setMessage] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/homepage-sections");
      const j = (await res.json()) as { items?: Section[] };
      setItems(j.items ?? []);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  function move(id: string, dir: -1 | 1) {
    const idx = items.findIndex((s) => s.id === id);
    const target = idx + dir;
    if (idx < 0 || target < 0 || target >= items.length) return;
    const next = [...items];
    const tmp = next[idx]!;
    next[idx] = next[target]!;
    next[target] = tmp;
    setItems(next.map((s, i) => ({ ...s, sortOrder: i })));
  }

  function toggleVisible(id: string) {
    setItems((prev) => prev.map((s) => (s.id === id ? { ...s, isVisible: !s.isVisible } : s)));
  }

  async function save() {
    setSaving(true);
    try {
    const res = await fetch("/api/admin/homepage-sections", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        sections: items.map((s, i) => ({ id: s.id, sortOrder: i, isVisible: s.isVisible })),
      }),
    });
    if (res.ok) {
      setMessage(t("admin.content.homepage.saved"));
      await load();
    }
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-3 text-sm">
      <ul className="space-y-2">
        {items.map((s) => (
          <li key={s.id} className="flex flex-wrap items-center gap-2 rounded border border-gray-200 bg-white p-2">
            <span className="font-medium">{s.type}</span>
            <label className="flex items-center gap-1">
              <input type="checkbox" checked={s.isVisible} onChange={() => toggleVisible(s.id)} />
              {t("admin.content.homepage.visible")}
            </label>
            <Button type="button" variant="secondary" onClick={() => move(s.id, -1)}>
              ↑
            </Button>
            <Button type="button" variant="secondary" onClick={() => move(s.id, 1)}>
              ↓
            </Button>
          </li>
        ))}
      </ul>
      <Button type="button" loading={saving} onClick={() => void save()}>
        {t("admin.content.homepage.save")}
      </Button>
      {message && <p className="text-green-700">{message}</p>}
    </div>
  );
}
