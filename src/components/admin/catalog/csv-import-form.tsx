"use client";
import { useShopI18n } from "@/hooks/use-shop-i18n";

import Link from "next/link";
import { useState } from "react";

import { adminErrorText } from "@/lib/permissions/permission-labels";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

type LineError = { line: number; message: string };

export function CsvImportForm() {
  const { t } = useShopI18n();

  const [csv, setCsv] = useState<File | null>(null);
  const [zip, setZip] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<LineError[]>([]);
  const [success, setSuccess] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrors([]);
    setSuccess(null);
    if (!csv) {
      return;
    }
    setLoading(true);
    const fd = new FormData();
    fd.set("csv", csv);
    if (zip) {
      fd.set("zip", zip);
    }
    try {
      const res = await fetch("/api/admin/products/import", { method: "POST", body: fd });
      const j = (await res.json()) as {
        error?: string;
        errors?: LineError[];
        importedProducts?: number;
      };
      if (!res.ok) {
        setErrors(j.errors ?? [{ line: 0, message: adminErrorText(j, t("errors.generic")) }]);
        return;
      }
      setSuccess(
        `${t("catalog.import.success")} (${j.importedProducts ?? 0})`,
      );
    } catch {
      setErrors([{ line: 0, message: t("errors.generic") }]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card className="max-w-xl space-y-4">
      <h1 className="text-lg font-semibold text-gray-900">{t("catalog.import.title")}</h1>
      <p className="text-sm text-gray-600">{t("catalog.import.hint")}</p>
      <p className="flex flex-wrap gap-2 text-sm">
        <button
          type="button"
          className="text-[var(--color-primary)]"
          onClick={() => {
            window.location.href = "/api/admin/products/export";
          }}
        >
          {t("catalog.import.exportLink")}
        </button>
        <Link href="/admin/products" className="text-[var(--color-primary)]">
          {t("admin.nav.products")}
        </Link>
      </p>
      <form className="space-y-3" onSubmit={onSubmit}>
        <label className="block space-y-1 text-sm">
          <span>{t("catalog.import.csv")}</span>
          <input type="file" accept=".csv,text/csv" required onChange={(e) => setCsv(e.target.files?.[0] ?? null)} />
        </label>
        <label className="block space-y-1 text-sm">
          <span>{t("catalog.import.zip")}</span>
          <input type="file" accept=".zip,application/zip" onChange={(e) => setZip(e.target.files?.[0] ?? null)} />
        </label>
        <Button type="submit" loading={loading} disabled={!csv}>
          {t("catalog.import.submit")}
        </Button>
      </form>
      {success && <p className="text-sm text-green-700">{success}</p>}
      {errors.length > 0 && (
        <ul className="list-inside list-disc space-y-1 text-sm text-red-700">
          {errors.map((err, i) => (
            <li key={`${err.line}-${i}`}>
              {err.line > 0 ? `${err.line}: ` : ""}
              {err.message}
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
