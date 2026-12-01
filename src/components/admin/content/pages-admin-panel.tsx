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

type PageRow = {
  id: string;
  title: string;
  slug: string;
  isPublished: boolean;
  enStatus: EnCompletenessStatus;
};

export function PagesAdminPanel({ initial }: { initial: PageRow[] }) {
  const { t } = useShopI18n();
  const bilingual = useAdminBilingual();
  const router = useRouter();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [slug, setSlug] = useState("");
  const [seoTitle, setSeoTitle] = useState("");
  const [seoDescription, setSeoDescription] = useState("");
  const [isPublished, setIsPublished] = useState(false);
  const [en, setEn] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);

  async function openEdit(row: PageRow) {
    setEditId(row.id);
    setTitle(row.title);
    setSlug(row.slug);
    setIsPublished(row.isPublished);
    setBody("");
    setSeoTitle("");
    setSeoDescription("");
    setEn({});
    const res = await fetch(`/api/admin/pages/${row.id}`);
    if (res.ok) {
      const j = (await res.json()) as {
        item?: {
          body: string;
          seoTitle: string | null;
          seoDescription: string | null;
          translations?: Array<{ locale: string } & Record<string, string | null>>;
        };
      };
      const item = j.item;
      if (item) {
        setBody(item.body);
        setSeoTitle(item.seoTitle ?? "");
        setSeoDescription(item.seoDescription ?? "");
        setEn(
          enFieldsFromRows(item.translations, [
            "title",
            "body",
            "seoTitle",
            "seoDescription",
            "slug",
          ]),
        );
      }
    }
    setOpen(true);
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const payload = {
        title: title.trim(),
        body: body.trim(),
        slug: slug.trim() || undefined,
        seoTitle: seoTitle.trim() || null,
        seoDescription: seoDescription.trim() || null,
        isPublished,
        ...(enPayloadIfAny(en) ? { en: enPayloadIfAny(en) } : {}),
      };
      const res = await fetch(editId ? `/api/admin/pages/${editId}` : "/api/admin/pages", {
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
          setTitle("");
          setBody("");
          setSlug("");
          setSeoTitle("");
          setSeoDescription("");
          setIsPublished(false);
          setEn({});
          setOpen(true);
        }}
      >
        {t("admin.pages.add")}
      </Button>
      <Card className="divide-y divide-gray-100 p-0">
        {initial.map((row) => (
          <div key={row.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-medium">{row.title}</span>
              {bilingual ? <EnStatusBadge status={row.enStatus} /> : null}
              <span className="ms-2 text-xs text-gray-500" dir="ltr">
                /{row.slug}
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              {row.isPublished ? (
                <a
                  href={`/en/page/${row.slug}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm text-[var(--color-primary)] hover:underline"
                >
                  {t("admin.localized.viewStorefrontEn")}
                </a>
              ) : null}
              <Button type="button" variant="secondary" onClick={() => void openEdit(row)}>
                {t("catalog.products.edit")}
              </Button>
            </div>
          </div>
        ))}
      </Card>
      <Modal open={open} onClose={() => setOpen(false)} title={t("admin.pages.title")} closeLabel={t("checkout.addressBook.cancel")}>
        <form className="space-y-3" onSubmit={(e) => void onSubmit(e)}>
          <LocalizedFields
            fields={[
              { key: "title", label: t("catalog.products.name"), faRequired: true },
              { key: "body", label: t("catalog.products.description"), kind: "textarea", rows: 8, faRequired: true },
              { key: "seoTitle", label: t("catalog.products.seoTitle") },
              { key: "seoDescription", label: t("catalog.products.seoDescription"), kind: "textarea", rows: 2 },
              { key: "slug", label: t("catalog.products.slug"), ltr: true },
            ]}
            fa={{ title, body, seoTitle, seoDescription, slug }}
            en={en}
            onFaChange={(k, v) => {
              if (k === "title") setTitle(v);
              else if (k === "body") setBody(v);
              else if (k === "seoTitle") setSeoTitle(v);
              else if (k === "seoDescription") setSeoDescription(v);
              else if (k === "slug") setSlug(v);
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