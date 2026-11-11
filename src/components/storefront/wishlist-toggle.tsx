"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { t } from "@/lib/i18n";

export function WishlistToggle({ variantId }: { variantId: string }) {
  const [inWishlist, setInWishlist] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const res = await fetch("/api/account/wishlist");
      if (!res.ok) return;
      const j = (await res.json()) as { variantIds?: string[] };
      if (!cancelled) {
        setInWishlist(Boolean(j.variantIds?.includes(variantId)));
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [variantId]);

  async function toggle() {
    setBusy(true);
    try {
      const res = await fetch(
        inWishlist ? `/api/account/wishlist?variantId=${encodeURIComponent(variantId)}` : "/api/account/wishlist",
        inWishlist
          ? { method: "DELETE" }
          : {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ variantId }),
            },
      );
      if (res.ok) setInWishlist(!inWishlist);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Button type="button" variant="secondary" disabled={busy} onClick={() => void toggle()}>
      {inWishlist ? t("account.wishlist.remove") : t("account.wishlist.add")}
    </Button>
  );
}
