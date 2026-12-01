"use client";
import { useShopI18n } from "@/hooks/use-shop-i18n";

import { useState } from "react";
import type { ShopLocale } from "@/i18n/config";
import { LOCALE_MODES, type LocaleMode, isSingleLocaleMode } from "@/lib/i18n/locale-mode";

import { adminErrorText } from "@/lib/permissions/permission-labels";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

type Props = {
  initialLocale: ShopLocale;
  initialMode: LocaleMode;
};

export function LocalizationSettingsForm({ initialLocale, initialMode }: Props) {
  const { t } = useShopI18n();

  const [localeMode, setLocaleMode] = useState<LocaleMode>(initialMode);
  const [defaultLocale, setDefaultLocale] = useState<ShopLocale>(initialLocale);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const modeChanged = localeMode !== initialMode;

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setMessage(null);
    setError(null);

    if (modeChanged) {
      const confirmText = t("admin.localization.modeChangeConfirm", {
        mode: t(`admin.localization.mode.${localeMode}`),
      });
      if (!window.confirm(confirmText)) {
        return;
      }
    }

    setLoading(true);
    try {
      const body: { localeMode: LocaleMode; defaultLocale?: ShopLocale } = { localeMode };
      if (localeMode === "BOTH") {
        body.defaultLocale = defaultLocale;
      }
      const res = await fetch("/api/admin/settings/localization", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!res.ok) {
        const j = (await res.json()) as { error?: string; code?: string };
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
          <span className="text-sm text-gray-700">{t("admin.localization.localeMode")}</span>
          <select
            className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm"
            value={localeMode}
            onChange={(e) => setLocaleMode(e.target.value as LocaleMode)}
          >
            {LOCALE_MODES.map((mode) => (
              <option key={mode} value={mode}>
                {t(`admin.localization.mode.${mode}`)}
              </option>
            ))}
          </select>
        </label>
        {modeChanged ? (
          <p className="text-sm text-amber-800" role="status">
            {t("admin.localization.modeChangeHint")}
          </p>
        ) : null}
        {localeMode === "BOTH" ? (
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
        ) : (
          <p className="text-sm text-gray-600">
            {t("admin.localization.singleModeActive", {
              locale: t(isSingleLocaleMode(localeMode) && localeMode === "EN_ONLY" ? "locale.en" : "locale.fa"),
            })}
          </p>
        )}
        {error ? <p className="text-sm text-red-600">{error}</p> : null}
        {message ? <p className="text-sm text-emerald-700">{message}</p> : null}
        <Button type="submit" loading={loading}>
          {t("admin.localization.save")}
        </Button>
      </form>
    </Card>
  );
}