"use client";
import { useShopI18n } from "@/hooks/use-shop-i18n";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

import { readAdminError } from "@/lib/permissions/permission-labels";

export function QuestionModeratePanel({ questionId }: { questionId: string }) {
  const { t } = useShopI18n();

  const [answer, setAnswer] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function moderate(action: "approve" | "reject") {
    setBusy(true);
    setError(null);
    try {
    const res = await fetch(`/api/admin/questions/${questionId}/moderate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, answer: action === "approve" ? answer : undefined }),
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
      <Textarea value={answer} onChange={(e) => setAnswer(e.target.value)} placeholder={t("admin.content.questions.answerPlaceholder")} rows={2} />
      {error ? <p className="text-sm text-red-600">{error}</p> : null}
      <div className="flex gap-2">
        <Button type="button" loading={busy} onClick={() => void moderate("approve")}>
          {t("admin.content.questions.approve")}
        </Button>
        <Button type="button" variant="secondary" loading={busy} disabled={busy} onClick={() => void moderate("reject")}>
          {t("admin.content.questions.reject")}
        </Button>
      </div>
    </div>
  );
}
