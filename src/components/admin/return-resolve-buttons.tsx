"use client";
import { useShopI18n } from "@/hooks/use-shop-i18n";

import { useState } from "react";
import { Button } from "@/components/ui/button";

import { readAdminError } from "@/lib/permissions/permission-labels";

export function ReturnResolveButtons({ returnId }: { returnId: string }) {
  const { t } = useShopI18n();

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function resolve(approve: boolean) {
    setBusy(true);
    setError(null);
    try {
    const res = await fetch(`/api/admin/returns/${returnId}/resolve`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ approve, restock: approve }),
    });
    if (!res.ok) {
      setError(await readAdminError(res, t("errors.generic")));
      return;
    }
    window.location.reload();
    } finally {
    setBusy(false);
    }
  }
  return (
    <div className="mt-2 space-y-2">
      {error ? <p className="text-sm text-red-600">{error}</p> : null}
      <div className="flex gap-2">
      <Button type="button" loading={busy} onClick={() => void resolve(true)}>
        {t("admin.returns.approve")}
      </Button>
      <Button type="button" variant="secondary" loading={busy} disabled={busy} onClick={() => void resolve(false)}>
        {t("admin.returns.reject")}
      </Button>
      </div>
    </div>
  );
}
