"use client";
import { useShopI18n } from "@/hooks/use-shop-i18n";

import { useCallback, useEffect, useState } from "react";
import { FaDate } from "@/components/ui/fa-date";

import { Button } from "@/components/ui/button";
import { StaleWhileLoading } from "@/components/ui/stale-while-loading";

type ActivityItem = {
  id: string;
  action: string;
  entityType: string;
  entityId: string;
  createdAt: string;
  staff: { name: string; phone: string } | null;
  diff: unknown;
};

export function ActivityPanel() {
  const { t } = useShopI18n();

  const [items, setItems] = useState<ActivityItem[]>([]);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/activity?page=${page}`);
      const data = await res.json();
      if (res.ok) {
        setItems(data.items ?? []);
        setPages(data.pages ?? 1);
      }
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="space-y-4">
      <StaleWhileLoading loading={loading}>
      <ul className="divide-y divide-gray-100 rounded border border-gray-200 bg-white text-sm">
        {items.map((item) => (
          <li key={item.id} className="space-y-1 px-3 py-3">
            <div className="flex flex-wrap justify-between gap-2">
              <span className="font-medium text-gray-900">
                {item.action} · {item.entityType} · {item.entityId.slice(0, 8)}
              </span>
              <FaDate value={item.createdAt} withTime className="text-gray-500" />
            </div>
            <p className="text-gray-600">
              {item.staff
                ? `${item.staff.name} (${item.staff.phone})`
                : t("admin.activity.system")}
            </p>
          </li>
        ))}
        {!items.length && !loading ? (
          <li className="px-3 py-6 text-center text-gray-500">{t("admin.activity.empty")}</li>
        ) : null}
      </ul>
      </StaleWhileLoading>
      <div className="flex flex-wrap items-center gap-2">
        <Button type="button" variant="secondary" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
          {t("admin.activity.prev")}
        </Button>
        <span className="text-sm text-gray-600">
          {page} / {pages}
        </span>
        <Button
          type="button"
          variant="secondary"
          disabled={page >= pages}
          onClick={() => setPage((p) => p + 1)}
        >
          {t("admin.activity.next")}
        </Button>
      </div>
    </div>
  );
}
