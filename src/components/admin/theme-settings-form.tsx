"use client";
import { useShopI18n } from "@/hooks/use-shop-i18n";

import { useState } from "react";

import { adminErrorText } from "@/lib/permissions/permission-labels";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";

type Props = {
  initialPrimary: string;
  initialAccent: string;
  initialRadius: string;
};

export function ThemeSettingsForm({ initialPrimary, initialAccent, initialRadius }: Props) {
  const { t } = useShopI18n();

  const [primaryColor, setPrimaryColor] = useState(initialPrimary);
  const [accentColor, setAccentColor] = useState(initialAccent);
  const [radius, setRadius] = useState(initialRadius);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setMessage(null);
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/admin/settings/theme", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ primaryColor, accentColor, radius }),
      });
      if (!res.ok) {
        const j = (await res.json()) as { error?: string };
        setError(adminErrorText(j, t("errors.generic")));
        return;
      }
      setMessage(t("admin.theme.saved"));
      window.location.reload();
    } catch {
      setError(t("errors.generic"));
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card className="max-w-xl space-y-4">
      <h2 className="text-lg font-semibold text-gray-900">{t("admin.theme.title")}</h2>
      <form className="space-y-3" onSubmit={onSubmit}>
        <label className="block space-y-1">
          <span className="text-sm text-gray-700">{t("admin.theme.primary")}</span>
          <div className="flex flex-wrap items-center gap-2" dir="ltr">
            <input
              type="color"
              value={primaryColor}
              onChange={(ev) => setPrimaryColor(ev.target.value)}
              className="h-11 w-14 cursor-pointer rounded border border-gray-200"
            />
            <Input value={primaryColor} onChange={(ev) => setPrimaryColor(ev.target.value)} />
          </div>
        </label>
        <label className="block space-y-1">
          <span className="text-sm text-gray-700">{t("admin.theme.accent")}</span>
          <div className="flex flex-wrap items-center gap-2" dir="ltr">
            <input
              type="color"
              value={accentColor}
              onChange={(ev) => setAccentColor(ev.target.value)}
              className="h-11 w-14 cursor-pointer rounded border border-gray-200"
            />
            <Input value={accentColor} onChange={(ev) => setAccentColor(ev.target.value)} />
          </div>
        </label>
        <label className="block space-y-1">
          <span className="text-sm text-gray-700">{t("admin.theme.radius")}</span>
          <Input value={radius} onChange={(ev) => setRadius(ev.target.value)} dir="ltr" />
        </label>
        {error ? <p className="text-sm text-red-600">{error}</p> : null}
        {message ? <p className="text-sm text-emerald-700">{message}</p> : null}
        <Button type="submit" loading={loading}>
          {t("admin.theme.save")}
        </Button>
      </form>
    </Card>
  );
}
