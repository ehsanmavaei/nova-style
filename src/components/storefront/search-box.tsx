"use client";

import { useShopI18n } from "@/hooks/use-shop-i18n";
import { Link } from "@/i18n/navigation";
import { useEffect, useState } from "react";

type Suggestion = { slug: string; name: string };

export function SearchBox({ initialQ = "" }: { initialQ?: string }) {
  const { t } = useShopI18n();
  const [q, setQ] = useState(initialQ);
  const [items, setItems] = useState<Suggestion[]>([]);

  useEffect(() => {
    const query = q.trim();
    if (query.length < 2) {
      setItems([]);
      return;
    }
    const handle = setTimeout(() => {
      void fetch(`/api/search/suggest?q=${encodeURIComponent(query)}`)
        .then((r) => r.json())
        .then((j: { items?: Suggestion[] }) => setItems(j.items ?? []))
        .catch(() => setItems([]));
    }, 250);
    return () => clearTimeout(handle);
  }, [q]);

  return (
    <div className="space-y-3">
      <form action="/search" method="get" className="flex gap-2">
        <input
          name="q"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          className="flex-1 rounded-md border border-gray-200 px-3 py-2 text-sm"
          placeholder={t("store.search.placeholder")}
          autoComplete="off"
        />
        <button type="submit" className="rounded-md bg-[var(--color-primary)] px-4 py-2 text-sm text-white">
          {t("store.search.submit")}
        </button>
      </form>
      {items.length > 0 && (
        <ul className="rounded-md border border-gray-100 bg-white shadow-sm">
          {items.map((item) => (
            <li key={item.slug}>
              <Link className="block px-3 py-2 text-sm hover:bg-gray-50" href={`/p/${item.slug}`}>
                {item.name}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
