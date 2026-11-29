"use client";
import { useShopI18n } from "@/hooks/use-shop-i18n";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { adminErrorText } from "@/lib/permissions/permission-labels";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type Props = {
  title: string;
  nameLabel: string;
  slugLabel: string;
  addLabel: string;
  apiPath: string;
  extra?: React.ReactNode;
};

export function SimpleEntityForm({ title, nameLabel, slugLabel, addLabel, apiPath, extra }: Props) {
  const { t } = useShopI18n();

  const router = useRouter();
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(apiPath, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, slug: slug || undefined }),
      });
      if (!res.ok) {
        const j = (await res.json()) as { error?: string };
        setError(adminErrorText(j, t("errors.generic")));
        return;
      }
      setName("");
      setSlug("");
      router.refresh();
    } catch {
      setError(t("errors.generic"));
    } finally {
      setLoading(false);
    }
  }

  return (
    <form className="space-y-3 rounded border border-gray-100 bg-white p-4" onSubmit={onSubmit}>
      <h2 className="font-medium text-gray-900">{title}</h2>
      {extra}
      <label className="block space-y-1">
        <span className="text-sm text-gray-700">{nameLabel}</span>
        <Input value={name} onChange={(e) => setName(e.target.value)} required />
      </label>
      <label className="block space-y-1" dir="ltr">
        <span className="text-sm text-gray-700">{slugLabel}</span>
        <Input value={slug} onChange={(e) => setSlug(e.target.value)} />
      </label>
      {error && <p className="text-sm text-red-600">{error}</p>}
      <Button type="submit" loading={loading}>
        {addLabel}
      </Button>
    </form>
  );
}
