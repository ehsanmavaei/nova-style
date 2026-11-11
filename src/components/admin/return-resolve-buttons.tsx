"use client";

import { Button } from "@/components/ui/button";
import { t } from "@/lib/i18n";

export function ReturnResolveButtons({ returnId }: { returnId: string }) {
  async function resolve(approve: boolean) {
    await fetch(`/api/admin/returns/${returnId}/resolve`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ approve, restock: approve }),
    });
    window.location.reload();
  }
  return (
    <div className="mt-2 flex gap-2">
      <Button type="button" onClick={() => void resolve(true)}>
        {t("admin.returns.approve")}
      </Button>
      <Button type="button" variant="secondary" onClick={() => void resolve(false)}>
        {t("admin.returns.reject")}
      </Button>
    </div>
  );
}
