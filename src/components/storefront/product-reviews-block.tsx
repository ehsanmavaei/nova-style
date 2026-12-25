"use client";

import { useShopI18n } from "@/hooks/use-shop-i18n";
import { useCallback, useEffect, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { FaDate } from "@/components/ui/fa-date";
import { StaleWhileLoading } from "@/components/ui/stale-while-loading";
import { SkeletonTextLines } from "@/components/ui/skeletons";

type ReviewRow = {
  id: string;
  rating: number;
  title: string | null;
  body: string | null;
  createdAt: string;
  verifiedPurchase: boolean;
  authorLabel: string;
};

export function ProductReviewsBlock({ productSlug }: { productSlug: string }) {
  const { t } = useShopI18n();
  const [items, setItems] = useState<ReviewRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [rating, setRating] = useState(5);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [imageKeys, setImageKeys] = useState<string[]>([]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/storefront/products/${encodeURIComponent(productSlug)}/reviews`);
      const j = (await res.json()) as { items?: ReviewRow[] };
      setItems(j.items ?? []);
    } finally {
      setLoading(false);
    }
  }, [productSlug]);

  useEffect(() => {
    void load();
  }, [load]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMessage(null);
    try {
      const res = await fetch(`/api/account/products/${encodeURIComponent(productSlug)}/reviews`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          rating,
          title: title || undefined,
          body: body || undefined,
          imageKeys: imageKeys.length ? imageKeys : undefined,
        }),
      });
      const j = (await res.json()) as { error?: string };
      if (!res.ok) {
        setMessage(j.error ?? t("errors.generic"));
        return;
      }
      setMessage(t("reviews.submitted"));
      setTitle("");
      setBody("");
      await load();
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="mt-10 space-y-4 border-t border-gray-200 pt-8">
      <h2 className="text-lg font-semibold">{t("reviews.title")}</h2>
      <StaleWhileLoading loading={loading}>
        {loading && items.length === 0 ? (
          <SkeletonTextLines lines={4} />
        ) : items.length === 0 ? (
          <p className="text-sm text-gray-600">{t("reviews.empty")}</p>
        ) : (
          <ul className="space-y-3">
            {items.map((r) => (
              <li key={r.id} className="rounded border border-gray-100 p-3 text-sm">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-medium">{r.authorLabel}</span>
                  <span aria-hidden>{"★".repeat(r.rating)}</span>
                  {r.verifiedPurchase && <Badge variant="success">{t("reviews.verifiedBadge")}</Badge>}
                </div>
                {r.title && <p className="mt-1 font-semibold">{r.title}</p>}
                {r.body && <p className="mt-1 text-gray-700">{r.body}</p>}
                <FaDate value={r.createdAt} withTime className="mt-2 block text-xs text-gray-500" />
              </li>
            ))}
          </ul>
        )}
      </StaleWhileLoading>
      <form onSubmit={(e) => void submit(e)} className="space-y-2 rounded border border-gray-200 p-4 text-sm">
        <p className="font-medium">{t("reviews.writeTitle")}</p>
        <label className="flex items-center gap-2">
          <span>{t("reviews.rating")}</span>
          <Input
            type="number"
            min={1}
            max={5}
            value={rating}
            onChange={(e) => setRating(Number(e.target.value))}
            className="w-20"
          />
        </label>
        <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder={t("reviews.fieldTitle")} />
        <Textarea value={body} onChange={(e) => setBody(e.target.value)} placeholder={t("reviews.fieldBody")} rows={3} />
        <label className="block space-y-1">
          <span>{t("reviews.photos")}</span>
          <input
            type="file"
            accept="image/*"
            className="text-xs"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (!file) return;
              void (async () => {
                const fd = new FormData();
                fd.set("file", file);
                const res = await fetch("/api/account/uploads/review", { method: "POST", body: fd });
                const j = (await res.json()) as { imageKey?: string };
                if (j.imageKey) setImageKeys((keys) => [...keys, j.imageKey!].slice(0, 4));
              })();
            }}
          />
        </label>
        <Button type="submit" loading={busy}>
          {t("reviews.submit")}
        </Button>
        {message && <p className="text-green-700">{message}</p>}
      </form>
    </section>
  );
}
