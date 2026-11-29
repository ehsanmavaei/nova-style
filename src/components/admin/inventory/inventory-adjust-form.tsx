"use client";
import { useShopI18n } from "@/hooks/use-shop-i18n";

import { StockLogReason } from "@prisma/client";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { adminErrorText } from "@/lib/permissions/permission-labels";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type Props = {
  variantId: string;
  currentOnHand: number;
};

export function InventoryAdjustForm({ variantId, currentOnHand }: Props) {
  const { t } = useShopI18n();

  const router = useRouter();
  const [newOnHand, setNewOnHand] = useState(String(currentOnHand));
  const [note, setNote] = useState("");
  const [reason, setReason] = useState<StockLogReason>(StockLogReason.MANUAL);
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setOk(false);
    const res = await fetch("/api/admin/inventory/adjust", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        variantId,
        newOnHand: Number.parseInt(newOnHand, 10),
        reason,
        note,
      }),
    });
    if (!res.ok) {
      const j = (await res.json()) as { error?: string };
      setError(adminErrorText(j, t("errors.generic")));
      return;
    }
    setOk(true);
    router.refresh();
  }

  return (
    <form className="flex flex-wrap items-end gap-2" onSubmit={onSubmit}>
      <label className="space-y-1 text-sm">
        <span>{t("inventory.newOnHand")}</span>
        <Input value={newOnHand} onChange={(e) => setNewOnHand(e.target.value)} dir="ltr" className="w-24" />
      </label>
      <label className="space-y-1 text-sm">
        <span>{t("inventory.reason")}</span>
        <select
          className="rounded-md border border-gray-200 px-2 py-2 text-sm"
          value={reason}
          onChange={(e) => setReason(e.target.value as StockLogReason)}
        >
          <option value={StockLogReason.MANUAL}>{t("inventory.reasonManual")}</option>
          <option value={StockLogReason.RESTOCK}>{t("inventory.reasonRestock")}</option>
          <option value={StockLogReason.DAMAGE}>{t("inventory.reasonDamage")}</option>
        </select>
      </label>
      <label className="min-w-48 flex-1 space-y-1 text-sm">
        <span>{t("inventory.note")}</span>
        <Input value={note} onChange={(e) => setNote(e.target.value)} required />
      </label>
      <Button type="submit">{t("inventory.saveAdjust")}</Button>
      {error && <span className="text-sm text-red-600">{error}</span>}
      {ok && <span className="text-sm text-green-700">{t("inventory.saved")}</span>}
    </form>
  );
}
