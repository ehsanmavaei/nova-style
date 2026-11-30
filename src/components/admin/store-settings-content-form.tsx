"use client";

import { useState } from "react";
import { useShopI18n } from "@/hooks/use-shop-i18n";
import { LocalizedFields } from "@/components/admin/localized-fields";
import { enPayloadIfAny } from "@/lib/admin/en-payload";
import { adminErrorText } from "@/lib/permissions/permission-labels";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

type Initial = {
  storeName: string;
  address: string;
  defaultSeoTitle: string;
  defaultSeoDescription: string;
  maintenanceMessage: string;
  en: Record<string, string>;
};

export function StoreSettingsContentForm({ initial }: { initial: Initial }) {
  const { t } = useShopI18n();
  const [storeName, setStoreName] = useState(initial.storeName);
  const [address, setAddress] = useState(initial.address);
  const [defaultSeoTitle, setDefaultSeoTitle] = useState(initial.defaultSeoTitle);
  const [defaultSeoDescription, setDefaultSeoDescription] = useState(initial.defaultSeoDescription);
  const [maintenanceMessage, setMaintenanceMessage] = useState(initial.maintenanceMessage);
  const [en, setEn] = useState(initial.en);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setMessage(null);
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/admin/settings/store-content", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          storeName: storeName.trim(),
          address: address.trim() || null,
          defaultSeoTitle: defaultSeoTitle.trim() || null,
          defaultSeoDescription: defaultSeoDescription.trim() || null,
          maintenanceMessage: maintenanceMessage.trim() || null,
          ...(enPayloadIfAny(en) ? { en: enPayloadIfAny(en) } : {}),
        }),
      });
      if (!res.ok) {
        setError(adminErrorText((await res.json()) as { code?: string }, t("errors.generic")));
        return;
      }
      setMessage(t("admin.storeContent.saved"));
    } catch {
      setError(t("errors.generic"));
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card className="max-w-2xl space-y-4 p-4">
      <h2 className="text-lg font-semibold text-gray-900">{t("admin.storeContent.title")}</h2>
      <form className="space-y-3" onSubmit={(e) => void onSubmit(e)}>
        <LocalizedFields
          fields={[
            { key: "storeName", label: t("admin.storeContent.storeName"), faRequired: true },
            { key: "address", label: t("admin.storeContent.address"), kind: "textarea", rows: 2 },
            { key: "defaultSeoTitle", label: t("admin.storeContent.defaultSeoTitle") },
            { key: "defaultSeoDescription", label: t("admin.storeContent.defaultSeoDescription"), kind: "textarea", rows: 2 },
            { key: "maintenanceMessage", label: t("admin.storeContent.maintenanceMessage"), kind: "textarea", rows: 3 },
          ]}
          fa={{
            storeName,
            address,
            defaultSeoTitle,
            defaultSeoDescription,
            maintenanceMessage,
          }}
          en={en}
          onFaChange={(k, v) => {
            if (k === "storeName") setStoreName(v);
            else if (k === "address") setAddress(v);
            else if (k === "defaultSeoTitle") setDefaultSeoTitle(v);
            else if (k === "defaultSeoDescription") setDefaultSeoDescription(v);
            else if (k === "maintenanceMessage") setMaintenanceMessage(v);
          }}
          onEnChange={(k, v) => setEn((p) => ({ ...p, [k]: v }))}
        />
        {error ? <p className="text-sm text-red-600">{error}</p> : null}
        {message ? <p className="text-sm text-emerald-700">{message}</p> : null}
        <Button type="submit" loading={loading}>
          {t("admin.storeContent.save")}
        </Button>
      </form>
    </Card>
  );
}
