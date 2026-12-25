"use client";

import { useShopI18n } from "@/hooks/use-shop-i18n";
import { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { FaDate } from "@/components/ui/fa-date";

type QuestionRow = {
  id: string;
  authorName: string;
  body: string;
  answer: string | null;
  createdAt: string;
};

export function ProductQuestionsBlock({ productSlug }: { productSlug: string }) {
  const { t } = useShopI18n();
  const [items, setItems] = useState<QuestionRow[]>([]);
  const [authorName, setAuthorName] = useState("");
  const [body, setBody] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const res = await fetch(`/api/storefront/products/${encodeURIComponent(productSlug)}/questions`);
    const j = (await res.json()) as { items?: QuestionRow[] };
    setItems(j.items ?? []);
  }, [productSlug]);

  useEffect(() => {
    void load();
  }, [load]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMessage(null);
    try {
      const res = await fetch(`/api/storefront/products/${encodeURIComponent(productSlug)}/questions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ authorName, body }),
      });
      const j = (await res.json()) as { error?: string };
      if (!res.ok) {
        setMessage(j.error ?? t("errors.generic"));
        return;
      }
      setMessage(t("questions.submitted"));
      setBody("");
      await load();
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="mt-8 space-y-4 border-t border-gray-200 pt-8">
      <h2 className="text-lg font-semibold">{t("questions.title")}</h2>
      {items.length === 0 ? (
        <p className="text-sm text-gray-600">{t("questions.empty")}</p>
      ) : (
        <ul className="space-y-3 text-sm">
          {items.map((q) => (
            <li key={q.id} className="rounded border border-gray-100 p-3">
              <p className="font-medium">
                {q.authorName}: {q.body}
              </p>
              {q.answer && <p className="mt-2 text-gray-700">{t("questions.answer")}: {q.answer}</p>}
              <FaDate value={q.createdAt} className="mt-2 block text-xs text-gray-500" />
            </li>
          ))}
        </ul>
      )}
      <form onSubmit={(e) => void submit(e)} className="space-y-2 rounded border border-gray-200 p-4 text-sm">
        <p className="font-medium">{t("questions.askTitle")}</p>
        <Input value={authorName} onChange={(e) => setAuthorName(e.target.value)} placeholder={t("questions.author")} required />
        <Textarea value={body} onChange={(e) => setBody(e.target.value)} placeholder={t("questions.fieldBody")} rows={3} required />
        <Button type="submit" loading={busy}>
          {t("questions.submit")}
        </Button>
        {message && <p className="text-green-700">{message}</p>}
      </form>
    </section>
  );
}
