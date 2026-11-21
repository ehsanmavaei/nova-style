"use client";

import { useRouter } from "@/i18n/navigation";
import { useState } from "react";

export function CartLineControls({ itemId, quantity }: { itemId: string; quantity: number }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function patch(q: number) {
    setBusy(true);
    try {
      await fetch(`/api/cart/items/${itemId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ quantity: q }),
      });
      router.refresh();
      window.dispatchEvent(new CustomEvent("cart:updated"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={`flex items-center gap-2 ${busy ? "opacity-60" : ""}`} dir="ltr" aria-busy={busy || undefined}>
      <button type="button" disabled={busy || quantity <= 1} className="rounded border px-2" onClick={() => void patch(quantity - 1)}>
        −
      </button>
      <span>{quantity}</span>
      <button type="button" disabled={busy} className="rounded border px-2" onClick={() => void patch(quantity + 1)}>
        +
      </button>
    </div>
  );
}
