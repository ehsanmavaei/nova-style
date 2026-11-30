"use client";
import { useShopI18n } from "@/hooks/use-shop-i18n";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { LocalizedFields } from "@/components/admin/localized-fields";
import { applyDefaultHomepageSectionOrder } from "@/lib/homepage/default-section-order";

import { readAdminError } from "@/lib/permissions/permission-labels";

function sectionTypeLabel(type: string, tr: (key: string) => string): string {
  const key = `admin.homepageSections.${type}`;
  const label = tr(key);
  return label === key ? type : label;
}

type Section = {
  id: string;
  type: string;
  sortOrder: number;
  isVisible: boolean;
  config?: Record<string, unknown>;
  translations?: Array<{ locale: string; config: Record<string, unknown> }>;
};

export function AdminHomepageSections() {
  const { t } = useShopI18n();

  const [items, setItems] = useState<Section[]>([]);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [copySection, setCopySection] = useState<Section | null>(null);
  const [configFa, setConfigFa] = useState("");
  const [configEn, setConfigEn] = useState<Record<string, string>>({});
  const [copySaving, setCopySaving] = useState(false);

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

  function resetToDefault() {
    if (!window.confirm(t("admin.content.homepage.resetConfirm"))) {
      return;
    }
    setItems((prev) => applyDefaultHomepageSectionOrder(prev));
    setMessage(null);
  }

  async function save() {
    setSaving(true);
    setError(null);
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
    } else {
      setError(await readAdminError(res, t("errors.generic")));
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
            <span className="font-medium">{sectionTypeLabel(s.type, t)}</span>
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
            <Button
              type="button"
              variant="secondary"
              onClick={() => {
                setCopySection(s);
                setConfigFa(JSON.stringify(s.config ?? {}, null, 2));
                const enRow = s.translations?.find((tr) => tr.locale === "en");
                setConfigEn({
                  config: enRow ? JSON.stringify(enRow.config ?? {}, null, 2) : "",
                });
              }}
            >
              {t("admin.content.homepage.editCopy", { defaultValue: "Copy" })}
            </Button>
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap gap-2">
        <Button type="button" loading={saving} onClick={() => void save()}>
          {t("admin.content.homepage.save")}
        </Button>
        <Button type="button" variant="secondary" disabled={loading || saving} onClick={resetToDefault}>
          {t("admin.content.homepage.reset")}
        </Button>
      </div>
      {error ? <p className="text-sm text-red-600">{error}</p> : null}
      {message && <p className="text-green-700">{message}</p>}
      <Modal
        open={!!copySection}
        onClose={() => setCopySection(null)}
        title={t("admin.content.homepage.editCopy", { defaultValue: "Section copy" })}
        closeLabel={t("checkout.addressBook.cancel")}
      >
        <LocalizedFields
          fields={[
            {
              key: "config",
              label: t("admin.content.homepage.configJson", { defaultValue: "Config (JSON)" }),
              kind: "textarea",
              rows: 10,
              ltr: true,
            },
          ]}
          fa={{ config: configFa }}
          en={configEn}
          onFaChange={(_, v) => setConfigFa(v)}
          onEnChange={(_, v) => setConfigEn({ config: v })}
        />
        <Button
          type="button"
          className="mt-3"
          loading={copySaving}
          onClick={() => {
            if (!copySection) return;
            setCopySaving(true);
            void (async () => {
              try {
                let config: Record<string, unknown>;
                try {
                  config = JSON.parse(configFa) as Record<string, unknown>;
                } catch {
                  setError(t("validation.invalidInput"));
                  return;
                }
                let enConfig: Record<string, unknown> | undefined;
                if (configEn.config?.trim()) {
                  try {
                    enConfig = JSON.parse(configEn.config) as Record<string, unknown>;
                  } catch {
                    setError(t("validation.invalidInput"));
                    return;
                  }
                }
                const body: { config: Record<string, unknown>; en?: { config: Record<string, unknown> } } = {
                  config,
                };
                if (enConfig) {
                  body.en = { config: enConfig };
                }
                const res = await fetch(`/api/admin/homepage-sections/${copySection.id}`, {
                  method: "PUT",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify(body),
                });
                if (!res.ok) {
                  setError(await readAdminError(res, t("errors.generic")));
                  return;
                }
                setCopySection(null);
                await load();
              } finally {
                setCopySaving(false);
              }
            })();
          }}
        >
          {t("checkout.addressBook.save")}
        </Button>
      </Modal>
    </div>
  );
}
