"use client";

import { useCallback, useId, useMemo, useState } from "react";
import { useAdminStoreLocale } from "@/components/admin/admin-store-locale-provider";
import { useShopI18n } from "@/hooks/use-shop-i18n";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { enCompleteness, type ContentLocaleTab } from "@/lib/admin/localized-content";

export type LocalizedFieldKind = "input" | "textarea" | "slug";

export type LocalizedFieldDef = {
  key: string;
  label: string;
  kind?: LocalizedFieldKind;
  rows?: number;
  placeholder?: string;
  faRequired?: boolean;
  /** LTR even on FA tab (e.g. locale slug). */
  ltr?: boolean;
  /** Show field only on listed tabs (default: both). */
  locales?: ContentLocaleTab[];
  /** Optional stable id for FA input (focus targets). */
  htmlId?: string;
};

type Props = {
  fields: LocalizedFieldDef[];
  fa: Record<string, string>;
  en: Record<string, string>;
  onFaChange: (key: string, value: string) => void;
  onEnChange: (key: string, value: string) => void;
  defaultTab?: ContentLocaleTab;
  className?: string;
};

function fieldDir(tab: ContentLocaleTab, field: LocalizedFieldDef): "rtl" | "ltr" {
  if (field.ltr || field.kind === "slug") return "ltr";
  return tab === "fa" ? "rtl" : "ltr";
}

function LocalizedFieldPanel({
  loc,
  fields,
  fa,
  en,
  onFaChange,
  onEnChange,
  baseId,
  showEnChrome,
}: {
  loc: ContentLocaleTab;
  fields: LocalizedFieldDef[];
  fa: Record<string, string>;
  en: Record<string, string>;
  onFaChange: (key: string, value: string) => void;
  onEnChange: (key: string, value: string) => void;
  baseId: string;
  showEnChrome: boolean;
}) {
  const { t } = useShopI18n();
  const values = loc === "fa" ? fa : en;
  const onChange = loc === "fa" ? onFaChange : onEnChange;
  const onCopyFromFa = useCallback(
    (key: string) => {
      onEnChange(key, fa[key] ?? "");
    },
    [fa, onEnChange],
  );

  return (
    <div
      id={`${baseId}-panel-${loc}`}
      role={showEnChrome ? "tabpanel" : undefined}
      aria-labelledby={showEnChrome ? `${baseId}-tab-${loc}` : undefined}
      className="grid gap-3"
    >
      {fields
        .filter((field) => !field.locales || field.locales.includes(loc))
        .map((field) => {
          const inputId = loc === "fa" && field.htmlId ? field.htmlId : `${baseId}-${loc}-${field.key}`;
          const kind = field.kind ?? "input";
          const dir = fieldDir(loc, field);
          const required = field.faRequired;
          return (
            <div key={field.key} className="space-y-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label htmlFor={inputId} className="text-sm text-gray-700">
                  {field.label}
                  {required ? (
                    <span className="text-red-600" aria-hidden>
                      {" "}
                      *
                    </span>
                  ) : null}
                </label>
                {showEnChrome && loc === "en" ? (
                  <Button
                    type="button"
                    variant="ghost"
                    className="h-8 min-h-8 px-2 text-xs"
                    onClick={() => onCopyFromFa(field.key)}
                  >
                    {t("admin.localized.copyFromFa")}
                  </Button>
                ) : null}
              </div>
              {kind === "textarea" ? (
                <Textarea
                  id={inputId}
                  dir={dir}
                  rows={field.rows ?? 4}
                  value={values[field.key] ?? ""}
                  placeholder={field.placeholder}
                  required={required}
                  className="w-full"
                  onChange={(e) => onChange(field.key, e.target.value)}
                />
              ) : (
                <Input
                  id={inputId}
                  dir={dir}
                  value={values[field.key] ?? ""}
                  placeholder={field.placeholder}
                  required={required}
                  className="w-full"
                  onChange={(e) => onChange(field.key, e.target.value)}
                />
              )}
              {showEnChrome && loc === "en" ? (
                <p className="text-xs leading-5 text-gray-500">{t("admin.localized.enFallbackHint")}</p>
              ) : null}
            </div>
          );
        })}
    </div>
  );
}

export function LocalizedFields({
  fields,
  fa,
  en,
  onFaChange,
  onEnChange,
  defaultTab = "fa",
  className = "",
}: Props) {
  const { t } = useShopI18n();
  const { bilingual, contentLocale } = useAdminStoreLocale();
  const baseId = useId();
  const initialTab = bilingual ? defaultTab : contentLocale;
  const [tab, setTab] = useState<ContentLocaleTab>(initialTab);

  const enKeys = useMemo(
    () => fields.filter((f) => !f.locales || f.locales.includes("en")).map((f) => f.key),
    [fields],
  );
  const enBadge = useMemo(
    () => (bilingual ? enCompleteness(en, enKeys) : null),
    [bilingual, en, enKeys],
  );

  const activeTab = bilingual ? tab : contentLocale;

  if (!bilingual) {
    return (
      <section className={`space-y-3 ${className}`}>
        <LocalizedFieldPanel
          loc={contentLocale}
          fields={fields}
          fa={fa}
          en={en}
          onFaChange={onFaChange}
          onEnChange={onEnChange}
          baseId={baseId}
          showEnChrome={false}
        />
      </section>
    );
  }

  return (
    <section className={`space-y-3 ${className}`} aria-labelledby={`${baseId}-legend`}>
      <div className="flex flex-wrap items-center gap-2 border-b border-gray-200 pb-2" role="tablist" aria-label={t("admin.localized.tabsLabel")}>
        {(["fa", "en"] as const).map((loc) => {
          const selected = activeTab === loc;
          const label = loc === "fa" ? t("admin.localized.tabFa") : t("admin.localized.tabEn");
          return (
            <button
              key={loc}
              type="button"
              role="tab"
              id={`${baseId}-tab-${loc}`}
              aria-selected={selected}
              aria-controls={`${baseId}-panel-${loc}`}
              className={`tab-trigger min-h-10 px-3 py-2 text-sm ${
                selected ? "tab-trigger-active border-b-2 border-[var(--color-primary)] font-medium" : "tab-trigger-inactive text-gray-600"
              }`}
              onClick={() => setTab(loc)}
            >
              <span className="inline-flex items-center gap-2">
                {label}
                {loc === "en" ? (
                  <span
                    className="rounded-full bg-gray-100 px-2 py-0.5 text-xs font-normal text-gray-700"
                    title={t("admin.localized.enBadgeTitle")}
                  >
                    {t("admin.localized.enBadge", {
                      filled: String(enBadge?.filled ?? 0),
                      total: String(enBadge?.total ?? 0),
                    })}
                  </span>
                ) : null}
              </span>
            </button>
          );
        })}
      </div>

      {(["fa", "en"] as const).map((loc) => {
        const hidden = activeTab !== loc;
        return (
          <div key={loc} hidden={hidden} className={hidden ? "hidden" : undefined}>
            <LocalizedFieldPanel
              loc={loc}
              fields={fields}
              fa={fa}
              en={en}
              onFaChange={onFaChange}
              onEnChange={onEnChange}
              baseId={baseId}
              showEnChrome
            />
          </div>
        );
      })}
    </section>
  );
}