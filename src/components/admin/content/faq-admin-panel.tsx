"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useShopI18n } from "@/hooks/use-shop-i18n";
import { LocalizedFields } from "@/components/admin/localized-fields";
import { enFieldsFromRows } from "@/lib/admin/client-translations";
import { enPayloadIfAny } from "@/lib/admin/en-payload";
import { adminErrorText } from "@/lib/permissions/permission-labels";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Modal } from "@/components/ui/modal";
import { EnStatusBadge } from "@/components/admin/en-status-badge";
import { useAdminBilingual } from "@/components/admin/admin-store-locale-provider";
import type { EnCompletenessStatus } from "@/lib/admin/localized-content";
import { useToast } from "@/components/ui/toast";

type FaqRow = {
  id: string;
  question: string;
  sortOrder: number;
  isPublished: boolean;
  enStatus: EnCompletenessStatus;
};

export function FaqAdminPanel({ initial }: { initial: FaqRow[] }) {
  const { t } = useShopI18n();
  const bilingual = useAdminBilingual();
  const router = useRouter();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [isPublished, setIsPublished] = useState(true);
  const [en, setEn] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);

  async function openEdit(row: FaqRow) {
    setEditId(row.id);
    setQuestion(row.question);
    setIsPublished(row.isPublished);
    setAnswer("");
    setEn({});
    const res = await fetch(`/api/admin/faqs/${row.id}`);
    if (res.ok) {
      const j = (await res.json()) as {
        item?: { answer: string; translations?: Array<{ locale: string } & Record<string, string | null>> };
      };
      if (j.item) {
        setAnswer(j.item.answer);
        setEn(enFieldsFromRows(j.item.translations, ["question", "answer"]));
      }
    }
    setOpen(true);
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const payload = {
        question: question.trim(),
        answer: answer.trim(),
        isPublished,
        ...(enPayloadIfAny(en) ? { en: enPayloadIfAny(en) } : {}),
      };
      const res = await fetch(editId ? `/api/admin/faqs/${editId}` : "/api/admin/faqs", {
        method: editId ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        toast.show(adminErrorText((await res.json()) as { code?: string }, t("errors.generic")), "error");
        return;
      }
      toast.show(t("catalog.categories.saved"), "success");
      setOpen(false);
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-4">
      <Button
        type="button"
        onClick={() => {
          setEditId(null);
          setQuestion("");
          setAnswer("");
          setIsPublished(true);
          setEn({});
          setOpen(true);
        }}
      >
        {t("admin.faq.add")}
      </Button>
      <Card className="divide-y divide-gray-100 p-0">
        {initial.map((row) => (
          <div key={row.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
            <div className="flex flex-wrap items-center gap-2">
              <span>{row.question}</span>
              {bilingual ? <EnStatusBadge status={row.enStatus} /> : null}
            </div>
            <Button type="button" variant="secondary" onClick={() => void openEdit(row)}>
              {t("catalog.products.edit")}
            </Button>
          </div>
        ))}
      </Card>
      <Modal open={open} onClose={() => setOpen(false)} title={t("admin.faq.title")} closeLabel={t("checkout.addressBook.cancel")}>
        <form className="space-y-3" onSubmit={(e) => void onSubmit(e)}>
          <LocalizedFields
            fields={[
              { key: "question", label: t("admin.content.questions.title"), faRequired: true },
              { key: "answer", label: t("catalog.products.description"), kind: "textarea", rows: 6, faRequired: true },
            ]}
            fa={{ question, answer }}
            en={en}
            onFaChange={(k, v) => {
              if (k === "question") setQuestion(v);
              else if (k === "answer") setAnswer(v);
            }}
            onEnChange={(k, v) => setEn((p) => ({ ...p, [k]: v }))}
          />
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={isPublished} onChange={(e) => setIsPublished(e.target.checked)} />
            {t("admin.content.homepage.visible")}
          </label>
          <Button type="submit" loading={loading}>
            {t("checkout.addressBook.save")}
          </Button>
        </form>
      </Modal>
    </div>
  );
}