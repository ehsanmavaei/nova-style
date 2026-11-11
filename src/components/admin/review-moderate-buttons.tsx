"use client";

import { Button } from "@/components/ui/button";
import { t } from "@/lib/i18n";

export function ReviewModerateButtons({ reviewId }: { reviewId: string }) {
  async function moderate(action: "approve" | "reject") {
    await fetch(`/api/admin/reviews/${reviewId}/moderate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action }),
    });
    window.location.reload();
  }
  return (
    <div className="mt-2 flex gap-2">
      <Button type="button" onClick={() => void moderate("approve")}>
        {t("admin.content.reviews.approve")}
      </Button>
      <Button type="button" variant="secondary" onClick={() => void moderate("reject")}>
        {t("admin.content.reviews.reject")}
      </Button>
    </div>
  );
}
