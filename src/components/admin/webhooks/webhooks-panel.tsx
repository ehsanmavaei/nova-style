"use client";
import { useShopI18n } from "@/hooks/use-shop-i18n";

import { useCallback, useEffect, useState } from "react";

import { adminErrorText, readAdminError } from "@/lib/permissions/permission-labels";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type WebhookRow = {
  id: string;
  url: string;
  events: string[];
  isActive: boolean;
};

const EVENT_OPTS = ["order.created", "order.status_changed"];

export function WebhooksPanel() {
  const { t } = useShopI18n();

  const [items, setItems] = useState<WebhookRow[]>([]);
  const [url, setUrl] = useState("");
  const [events, setEvents] = useState<string[]>(["order.created"]);
  const [secret, setSecret] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const load = useCallback(async () => {
    const res = await fetch("/api/admin/webhooks");
    const data = await res.json();
    if (res.ok) setItems(data.items ?? []);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  function toggleEvent(ev: string) {
    setEvents((prev) => (prev.includes(ev) ? prev.filter((e) => e !== ev) : [...prev, ev]));
  }

  async function createEndpoint(e: React.FormEvent) {
    e.preventDefault();
    setMessage(null);
    setSecret(null);
    const res = await fetch("/api/admin/webhooks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url, events }),
    });
    const data = await res.json();
    if (res.ok) {
      setSecret(data.secret ?? null);
      setUrl("");
      await load();
      setMessage(t("admin.webhooks.created"));
    } else {
      setMessage(adminErrorText(data, t("errors.generic")));
    }
  }

  async function remove(id: string) {
    setMessage(null);
    const res = await fetch(`/api/admin/webhooks?id=${id}`, { method: "DELETE" });
    if (!res.ok) {
      setMessage(await readAdminError(res, t("errors.generic")));
      return;
    }
    await load();
  }

  return (
    <div className="space-y-4">
      {message ? <p className="text-sm text-[var(--color-primary)]">{message}</p> : null}
      {secret ? (
        <p className="rounded border border-amber-200 bg-amber-50 p-3 text-sm">
          {t("admin.webhooks.secretOnce")}: <code className="break-all">{secret}</code>
        </p>
      ) : null}
      <form className="space-y-3 rounded border border-gray-200 bg-white p-4" onSubmit={createEndpoint}>
        <h2 className="font-semibold">{t("admin.webhooks.add")}</h2>
        <Input placeholder="https://" value={url} onChange={(e) => setUrl(e.target.value)} />
        <div className="flex flex-wrap gap-3">
          {EVENT_OPTS.map((ev) => (
            <label key={ev} className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={events.includes(ev)} onChange={() => toggleEvent(ev)} />
              {ev}
            </label>
          ))}
        </div>
        <Button type="submit">{t("admin.webhooks.save")}</Button>
      </form>
      <ul className="divide-y divide-gray-100 rounded border border-gray-200 bg-white text-sm">
        {items.map((w) => (
          <li key={w.id} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2">
            <div>
              <p className="font-medium break-all">{w.url}</p>
              <p className="text-gray-600">{w.events.join(", ")}</p>
            </div>
            <Button type="button" variant="secondary" onClick={() => void remove(w.id)}>
              {t("admin.webhooks.delete")}
            </Button>
          </li>
        ))}
      </ul>
    </div>
  );
}
