"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { t } from "@/lib/i18n";

export function ReturnResolveButtons({ returnId }: { returnId: string }) {
  const [busy, setBusy] = useState(false);

  async function resolve(approve: boolean) {
    setBusy(true);
    try {
    await fetch(`/api/admin/returns/${returnId}/resolve`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ approve, restock: approve }),
    });
    window.location.reload();
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="mt-2 flex gap-2">
      <Button type="button" loading={busy} onClick={() => void resolve(true)}>
        {t("admin.returns.approve")}
      </Button>
      <Button type="button" variant="secondary" loading={busy} disabled={busy} onClick={() => void resolve(false)}>
        {t("admin.returns.reject")}
      </Button>
    </div>
  );
}
