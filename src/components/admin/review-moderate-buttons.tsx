"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { t } from "@/lib/i18n";

export function ReviewModerateButtons({ reviewId }: { reviewId: string }) {
  const [busy, setBusy] = useState(false);

  async function moderate(action: "approve" | "reject") {
    setBusy(true);
    try {
    await fetch(`/api/admin/reviews/${reviewId}/moderate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action }),
    });
    window.location.reload();
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="mt-2 flex gap-2">
      <Button type="button" loading={busy} onClick={() => void moderate("approve")}>
        {t("admin.content.reviews.approve")}
      </Button>
      <Button type="button" variant="secondary" loading={busy} disabled={busy} onClick={() => void moderate("reject")}>
        {t("admin.content.reviews.reject")}
      </Button>
    </div>
  );
}
