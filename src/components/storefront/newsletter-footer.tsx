"use client";

import { useShopI18n } from "@/hooks/use-shop-i18n";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function NewsletterFooter() {
  const { t } = useShopI18n();
  const [phone, setPhone] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMessage(null);
    try {
      const res = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone }),
      });
      const j = (await res.json()) as { error?: string };
      if (!res.ok) {
        setMessage(j.error ?? t("errors.generic"));
        return;
      }
      setMessage(t("newsletter.subscribed"));
      setPhone("");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="border-t border-gray-200 bg-gray-50 py-8">
      <div className="mx-auto max-w-6xl px-4">
        <h2 className="text-lg font-semibold">{t("newsletter.title")}</h2>
        <p className="mt-1 text-sm text-gray-600">{t("newsletter.hint")}</p>
        <form onSubmit={(e) => void submit(e)} className="mt-4 flex max-w-md flex-wrap gap-2">
          <Input
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder={t("newsletter.phonePlaceholder")}
            dir="ltr"
            className="flex-1"
            required
          />
          <Button type="submit" loading={busy}>
            {t("newsletter.submit")}
          </Button>
        </form>
        {message && <p className="mt-2 text-sm text-green-700">{message}</p>}
      </div>
    </section>
  );
}
