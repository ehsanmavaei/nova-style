"use client";
import { useShopI18n } from "@/hooks/use-shop-i18n";

import { useState } from "react";
import type { ShopLocale } from "@/i18n/config";

import { adminErrorText } from "@/lib/permissions/permission-labels";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

type Props = {
  initialLocale: ShopLocale;
};

export function LocalizationSettingsForm({ initialLocale }: Props) {
  const { t } = useShopI18n();

  const [defaultLocale, setDefaultLocale] = useState<ShopLocale>(initialLocale);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setMessage(null);
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/admin/settings/localization", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ defaultLocale }),
      });
      if (!res.ok) {
        const j = (await res.json()) as { error?: string };
        setError(adminErrorText(j, t("errors.generic")));
        return;
      }
      setMessage(t("admin.localization.saved"));
    } catch {
      setError(t("errors.generic"));
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card className="max-w-xl space-y-4">
      <h2 className="text-lg font-semibold text-gray-900">{t("admin.localization.title")}</h2>
      <p className="text-sm text-gray-600">{t("admin.localization.hint")}</p>
      <form className="space-y-3" onSubmit={onSubmit}>
        <label className="block space-y-1">
          <span className="text-sm text-gray-700">{t("admin.localization.defaultLocale")}</span>
          <select
            className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm"
            value={defaultLocale}
            onChange={(e) => setDefaultLocale(e.target.value as ShopLocale)}
          >
            <option value="fa">{t("locale.fa")}</option>
            <option value="en">{t("locale.en")}</option>
          </select>
        </label>
        {error ? <p className="text-sm text-red-600">{error}</p> : null}
        {message ? <p className="text-sm text-emerald-700">{message}</p> : null}
        <Button type="submit" loading={loading}>
          {t("admin.localization.save")}
        </Button>
      </form>
    </Card>
  );
}