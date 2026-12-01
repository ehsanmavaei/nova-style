"use client";
import { useShopI18n } from "@/hooks/use-shop-i18n";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FaDate } from "@/components/ui/fa-date";
import { ORDER_STATUS_OPTIONS, orderStatusLabel } from "@/lib/admin/status-labels";
import { localizeOrderTimelineNote } from "@/lib/order/timeline-note";

import { readAdminError } from "@/lib/permissions/permission-labels";

type Event = { id: string; toStatus: string; note: string | null; createdAt: string };
type Note = { id: string; body: string; staff: { name: string } };

export function OrderDetailPanel({
  orderId,
  orderNumber,
  status,
  trackingCode,
  events,
  notes,
}: {
  orderId: string;
  orderNumber: string;
  status: string;
  trackingCode: string | null;
  events: Event[];
  notes: Note[];
}) {
  const { t, locale } = useShopI18n();

  const [nextStatus, setNextStatus] = useState(status);
  const [tracking, setTracking] = useState(trackingCode ?? "");
  const [note, setNote] = useState("");
  const [refundAmount, setRefundAmount] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [statusBusy, setStatusBusy] = useState(false);
  const [noteBusy, setNoteBusy] = useState(false);
  const [refundBusy, setRefundBusy] = useState(false);

  async function saveStatus() {
    setStatusBusy(true);
    try {
    const res = await fetch(`/api/admin/orders/${orderId}/status`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: nextStatus, trackingCode: tracking || undefined }),
    });
    setMsg(res.ok ? t("admin.orders.saved") : await readAdminError(res, t("errors.generic")));
    if (res.ok) window.location.reload();
    } finally {
      setStatusBusy(false);
    }
  }

  async function addNote() {
    setNoteBusy(true);
    try {
    const res = await fetch(`/api/admin/orders/${orderId}/notes`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ body: note }),
    });
    if (!res.ok) {
      setMsg(await readAdminError(res, t("errors.generic")));
      return;
    }
    window.location.reload();
    } finally {
      setNoteBusy(false);
    }
  }

  async function refund(kind: "FULL" | "PARTIAL") {
  setRefundBusy(true);
  try {
    const amount = Number(refundAmount);
    const res = await fetch(`/api/admin/orders/${orderId}/refund`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ amount, kind, restock: true }),
    });
    setMsg(res.ok ? t("admin.orders.refundDone") : await readAdminError(res, t("errors.generic")));
  } finally {
    setRefundBusy(false);
  }
  }

  return (
    <div className="space-y-4 text-sm">
      <div className="grid gap-2 sm:grid-cols-2">
        <label className="block space-y-1">
          <span>{t("admin.orders.status")}</span>
          <select
            aria-label={t("admin.orders.status")}
            className="w-full rounded border border-gray-200 px-2 py-2"
            value={nextStatus}
            onChange={(e) => setNextStatus(e.target.value)}
          >
            {ORDER_STATUS_OPTIONS.map((s) => (
              <option key={s} value={s}>
                {orderStatusLabel(s)}
              </option>
            ))}
          </select>
        </label>
        <label className="block space-y-1">
          <span>{t("admin.orders.tracking")}</span>
          <Input value={tracking} onChange={(e) => setTracking(e.target.value)} dir="ltr" />
        </label>
      </div>
      <Button type="button" loading={statusBusy} onClick={() => void saveStatus()}>
        {t("admin.orders.saveStatus")}
      </Button>
      <div className="space-y-2">
        <Input value={note} onChange={(e) => setNote(e.target.value)} placeholder={t("admin.orders.notePlaceholder")} />
        <Button type="button" variant="secondary" loading={noteBusy} onClick={() => void addNote()}>
          {t("admin.orders.addNote")}
        </Button>
      </div>
      <div className="flex flex-wrap gap-2">
        <Input
          className="max-w-[10rem]"
          value={refundAmount}
          onChange={(e) => setRefundAmount(e.target.value)}
          placeholder={t("admin.orders.refundAmount")}
          dir="ltr"
        />
        <Button type="button" variant="secondary" loading={refundBusy} onClick={() => void refund("PARTIAL")}>
          {t("admin.orders.partialRefund")}
        </Button>
        <Button type="button" variant="secondary" loading={refundBusy} disabled={refundBusy} onClick={() => void refund("FULL")}>
          {t("admin.orders.fullRefund")}
        </Button>
      </div>
      {msg && <p>{msg}</p>}
      <div>
        <h3 className="font-semibold">{t("admin.orders.history")}</h3>
        <ul className="mt-1 space-y-1 text-xs text-gray-600">
          {events.map((e) => (
            <li key={e.id}>
              <FaDate value={e.createdAt} withTime className="text-gray-500" /> —{" "}
              {orderStatusLabel(e.toStatus)}{" "}
              {e.note
                ? `— ${localizeOrderTimelineNote(e.note, locale, orderNumber) ?? e.note}`
                : ""}
            </li>
          ))}
        </ul>
      </div>
      <div>
        <h3 className="font-semibold">{t("admin.orders.notes")}</h3>
        <ul className="mt-1 space-y-1 text-xs">
          {notes.map((n) => (
            <li key={n.id}>
              <strong>{n.staff.name}:</strong> {n.body}
            </li>
          ))}
        </ul>
      </div>
      <div className="flex flex-wrap gap-3">
        <a className="text-[var(--color-primary)] underline" href={`/admin/orders/${orderId}/invoice`} target="_blank">
          {t("admin.orders.invoiceA4")}
        </a>
        <a
          className="text-[var(--color-primary)] underline"
          href={`/admin/orders/${orderId}/invoice?thermal=1`}
          target="_blank"
        >
          {t("admin.orders.invoiceThermal")}
        </a>
        <a className="text-[var(--color-primary)] underline" href={`/admin/orders/${orderId}/packing`} target="_blank">
          {t("admin.orders.packing")}
        </a>
      </div>
    </div>
  );
}
