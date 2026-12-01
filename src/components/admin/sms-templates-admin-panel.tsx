"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { LocalizedFields } from "@/components/admin/localized-fields";
import { useAdminContentLocale } from "@/components/admin/admin-store-locale-provider";
import { useShopI18n } from "@/hooks/use-shop-i18n";
import { SMS_EVENT_PLACEHOLDERS, type SmsTemplateEvent } from "@/lib/sms/events";
import { renderSmsBody, samplePreviewVars } from "@/lib/sms/placeholders";
import { smsSegmentInfo } from "@/lib/sms/segments";
import { enFieldsFromRows } from "@/lib/admin/client-translations";
import { enPayloadIfAny } from "@/lib/admin/en-payload";
import { adminErrorText } from "@/lib/permissions/permission-labels";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useToast } from "@/components/ui/toast";

type TemplateRow = {
  id: string;
  event: string;
  body: string;
  isActive: boolean;
  translations: Array<{ locale: string; body: string }>;
};

export function SmsTemplatesAdminPanel({ initial }: { initial: TemplateRow[] }) {
  const { t } = useShopI18n();
  const contentLocale = useAdminContentLocale();
  const router = useRouter();
  const toast = useToast();
  const [activeId, setActiveId] = useState<string | null>(null);
  const [fa, setFa] = useState<Record<string, string>>({ body: "" });
  const [en, setEn] = useState<Record<string, string>>({ body: "" });
  const [previewTab, setPreviewTab] = useState<"fa" | "en">(contentLocale);
  const [loading, setLoading] = useState(false);

  const activeRow = initial.find((r) => r.id === activeId) ?? null;
  const eventKey = activeRow?.event as SmsTemplateEvent | undefined;

  const previewBody = useMemo(() => {
    if (!eventKey) return "";
    const template =
      previewTab === "en"
        ? en.body.trim() || t("admin.sms.enPreviewPlaceholder")
        : fa.body;
    const vars = samplePreviewVars(eventKey, previewTab);
    return renderSmsBody(template, vars);
  }, [eventKey, previewTab, fa.body, en.body]);

  const segment = useMemo(() => smsSegmentInfo(previewBody), [previewBody]);

  function openRow(row: TemplateRow) {
    setActiveId(row.id);
    setFa({ body: row.body });
    setEn(enFieldsFromRows(row.translations, ["body"]));
    setPreviewTab(contentLocale);
  }

  const primaryBody = contentLocale === "en" ? en.body : fa.body;
  const canSave = Boolean(primaryBody.trim());

  async function save() {
    if (!activeId || !canSave) return;
    setLoading(true);
    try {
      const faTrimmed = fa.body.trim();
      const enTrimmed = en.body.trim();
      const payload =
        contentLocale === "en"
          ? {
              body: enTrimmed,
              en: { body: enTrimmed },
            }
          : {
              body: faTrimmed,
              ...(enPayloadIfAny(en) ? { en: { body: enTrimmed || null } } : {}),
            };
      const res = await fetch(`/api/admin/sms-templates/${activeId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        toast.show(adminErrorText((await res.json()) as { code?: string }, t("errors.generic")), "error");
        return;
      }
      toast.show(t("admin.sms.saved"), "success");
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card className="divide-y divide-gray-100 p-0">
        {initial.map((row) => (
          <button
            key={row.id}
            type="button"
            className={`flex w-full flex-col items-start gap-1 px-4 py-3 text-right hover:bg-gray-50 ${activeId === row.id ? "bg-blue-50" : ""}`}
            onClick={() => openRow(row)}
          >
            <span className="font-mono text-xs text-gray-500">{row.event}</span>
            <span className="text-sm text-gray-900">
              {t(`admin.sms.events.${row.event}` as never)}
            </span>
          </button>
        ))}
      </Card>
      <div className="space-y-4">
        {!activeRow ? (
          <p className="text-sm text-gray-600">{t("admin.sms.pickTemplate")}</p>
        ) : (
          <>
            <div className="text-sm text-gray-600">
              <p>{t("admin.sms.placeholderHelp")}</p>
              <ul className="mt-1 list-inside list-disc font-mono text-xs">
                {(SMS_EVENT_PLACEHOLDERS[eventKey!] ?? []).map((p) => (
                  <li key={p}>{`{${p}}`}</li>
                ))}
              </ul>
            </div>
            <LocalizedFields
              fields={[
                {
                  key: "body",
                  label: t("admin.sms.fieldBody"),
                  kind: "textarea",
                  rows: 5,
                  faRequired: true,
                },
              ]}
              fa={fa}
              en={en}
              onFaChange={(k, v) => setFa((s) => ({ ...s, [k]: v }))}
              onEnChange={(k, v) => setEn((s) => ({ ...s, [k]: v }))}
            />
            <div
              role="group"
              aria-label={t("admin.sms.previewLabel")}
              className="space-y-2 rounded border border-gray-200 p-3"
            >
              {contentLocale === "fa" ? (
                <div className="flex gap-2">
                  {(["fa", "en"] as const).map((loc) => (
                    <button
                      key={loc}
                      type="button"
                      className={`rounded px-2 py-1 text-xs ${previewTab === loc ? "bg-gray-900 text-white" : "bg-gray-100"}`}
                      onClick={() => setPreviewTab(loc)}
                    >
                      {loc === "fa" ? t("admin.localized.tabFa") : t("admin.localized.tabEn")}
                    </button>
                  ))}
                </div>
              ) : null}
              <p className="whitespace-pre-wrap text-sm">{previewBody || "—"}</p>
              <p className="text-xs text-gray-600">
                {t("admin.sms.segmentCounter", {
                  chars: segment.charCount,
                  segments: segment.segmentCount,
                  encoding: segment.encoding === "ucs2" ? "UCS-2" : "GSM-7",
                })}
                {segment.overSingleSegment ? (
                  <span className="ms-2 font-medium text-amber-700">{t("admin.sms.multiSegmentWarning")}</span>
                ) : null}
              </p>
            </div>
            <Button type="button" disabled={loading || !canSave} onClick={save}>
              {t("admin.theme.save")}
            </Button>
          </>
        )}
      </div>
    </div>
  );
}