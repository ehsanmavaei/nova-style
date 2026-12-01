"use client";
import { useShopI18n } from "@/hooks/use-shop-i18n";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Pencil, Trash2 } from "lucide-react";

import { adminErrorText, readAdminError } from "@/lib/permissions/permission-labels";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Card } from "@/components/ui/card";
import { Modal } from "@/components/ui/modal";
import { Table, TBody, Td, Th, THead, Tr } from "@/components/ui/table";
import { EmptyState } from "@/components/ui/empty-state";
import { useToast } from "@/components/ui/toast";
import { LocalizedFields } from "@/components/admin/localized-fields";
import { SerpPreview } from "@/components/admin/serp-preview";
import { localizeStorefrontPath } from "@/lib/i18n/storefront-path";
import { EnStatusBadge } from "@/components/admin/en-status-badge";
import { enFieldsFromRows } from "@/lib/admin/client-translations";
import type { EnCompletenessStatus } from "@/lib/admin/localized-content";
import { useAdminBilingual } from "@/components/admin/admin-store-locale-provider";

export type CatalogEntityRow = {
  id: string;
  name: string;
  slug: string;
  parentName?: string | null;
  parentId?: string | null;
  enStatus: EnCompletenessStatus;
};

type ParentOption = { id: string; name: string };

type Props = {
  kind: "category" | "brand";
  rows: CatalogEntityRow[];
  parentOptions?: ParentOption[];
};

function apiBase(kind: Props["kind"]) {
  return kind === "category" ? "/api/admin/categories" : "/api/admin/brands";
}

export function CatalogEntityAdminPanel({ kind, rows, parentOptions = [] }: Props) {
  const { t } = useShopI18n();
  const bilingual = useAdminBilingual();

  const router = useRouter();
  const toast = useToast();
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [seoTitle, setSeoTitle] = useState("");
  const [seoDescription, setSeoDescription] = useState("");
  const [en, setEn] = useState<Record<string, string>>({});
  const [slug, setSlug] = useState("");
  const [parentId, setParentId] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const labels =
    kind === "category"
      ? {
          add: t("catalog.categories.add"),
          edit: t("catalog.categories.edit"),
          name: t("catalog.categories.name"),
          slug: t("catalog.categories.slug"),
          parent: t("catalog.categories.parent"),
          empty: t("catalog.categories.empty"),
          saved: t("catalog.categories.saved"),
          deleted: t("catalog.categories.deleted"),
          confirmDelete: t("catalog.categories.confirmDelete"),
        }
      : {
          add: t("catalog.brands.add"),
          edit: t("catalog.brands.edit"),
          name: t("catalog.brands.name"),
          slug: t("catalog.brands.slug"),
          parent: "",
          empty: t("catalog.brands.empty"),
          saved: t("catalog.brands.saved"),
          deleted: t("catalog.brands.deleted"),
          confirmDelete: t("catalog.brands.confirmDelete"),
        };

  function openCreate() {
    setEditingId(null);
    setName("");
    setDescription("");
    setSeoTitle("");
    setSeoDescription("");
    setEn({});
    setSlug("");
    setParentId("");
    setError(null);
    setModalOpen(true);
  }

  async function openEdit(row: CatalogEntityRow) {
    setEditingId(row.id);
    setName(row.name);
    setSlug(row.slug);
    setParentId(row.parentId ?? "");
    setDescription("");
    setSeoTitle("");
    setSeoDescription("");
    setEn({});
    setError(null);
    setModalOpen(true);
    if (kind === "brand" || kind === "category") {
      try {
        const res = await fetch(`${apiBase(kind)}/${row.id}`);
        if (res.ok) {
          const j = (await res.json()) as {
            item?: {
              description?: string | null;
              seoTitle?: string | null;
              seoDescription?: string | null;
              translations?: Array<{ locale: string } & Record<string, string | null>>;
            };
          };
          const item = j.item;
          if (item) {
            setDescription(item.description ?? "");
            setSeoTitle(item.seoTitle ?? "");
            setSeoDescription(item.seoDescription ?? "");
            setEn(
              enFieldsFromRows(item.translations, [
                "name",
                "description",
                "seoTitle",
                "seoDescription",
                "slug",
              ]),
            );
          }
        }
      } catch {
        /* noop */
      }
    }
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const base = apiBase(kind);
    const body: Record<string, unknown> = {
      name,
      slug: slug.trim() || undefined,
      ...(kind === "brand" || kind === "category"
        ? { description, seoTitle: seoTitle || null, seoDescription: seoDescription || null, en }
        : {}),
    };
    if (kind === "category") {
      body.parentId = parentId ? parentId : null;
    }
    try {
      const res = await fetch(editingId ? `${base}/${editingId}` : base, {
        method: editingId ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!res.ok) {
        const j = (await res.json()) as { error?: string };
        setError(adminErrorText(j, t("errors.generic")));
        return;
      }
      toast.show(labels.saved, "success");
      setModalOpen(false);
      router.refresh();
    } catch {
      setError(t("errors.generic"));
    } finally {
      setLoading(false);
    }
  }

  async function onDelete(row: CatalogEntityRow) {
    const confirmKey =
      kind === "category" ? "catalog.categories.confirmDelete" : "catalog.brands.confirmDelete";
    if (!window.confirm(t(confirmKey, { name: row.name }))) return;
    try {
      const res = await fetch(`${apiBase(kind)}/${row.id}`, { method: "DELETE" });
      if (!res.ok) {
        toast.show(await readAdminError(res, t("errors.generic")), "error");
        return;
      }
      toast.show(labels.deleted, "success");
      router.refresh();
    } catch {
      toast.show(t("errors.generic"), "error");
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap justify-end gap-2">
        <Button type="button" onClick={openCreate}>
          {labels.add}
        </Button>
      </div>

      {rows.length === 0 ? (
        <EmptyState title={labels.empty} action={<Button onClick={openCreate}>{labels.add}</Button>} />
      ) : (
        <Card className="overflow-hidden p-0">
          <div className="overflow-x-auto">
            <Table className="rounded-none shadow-none ring-0">
              <THead>
                <Tr>
                  <Th>{labels.name}</Th>
                  <Th>{labels.slug}</Th>
                  {kind === "category" ? <Th>{labels.parent}</Th> : null}
                  {bilingual ? <Th>{t("admin.localized.tabEn")}</Th> : null}
                  <Th className="w-28">{t("catalog.products.rowActions")}</Th>
                </Tr>
              </THead>
              <TBody>
                {rows.map((row) => (
                  <Tr key={row.id}>
                    <Td>{row.name}</Td>
                    <Td>
                      <span dir="ltr">{row.slug}</span>
                    </Td>
                    {kind === "category" ? <Td>{row.parentName ?? "—"}</Td> : null}
                    {bilingual ? (
                      <Td>
                        <EnStatusBadge status={row.enStatus} />
                      </Td>
                    ) : null}
                    <Td>
                      <div className="flex gap-1">
                        <button
                          type="button"
                          className="btn-icon"
                          aria-label={labels.edit}
                          onClick={() => openEdit(row)}
                        >
                          <Pencil className="h-4 w-4" aria-hidden />
                        </button>
                        <button
                          type="button"
                          className="btn-icon-danger"
                          aria-label={t("catalog.products.delete")}
                          onClick={() => void onDelete(row)}
                        >
                          <Trash2 className="h-4 w-4" aria-hidden />
                        </button>
                      </div>
                    </Td>
                  </Tr>
                ))}
              </TBody>
            </Table>
          </div>
        </Card>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? labels.edit : labels.add}
        closeLabel={t("checkout.addressBook.cancel")}
      >
        <form className="space-y-3" onSubmit={onSubmit}>
          {kind === "brand" || kind === "category" ? (
            <LocalizedFields
              fields={[
                { key: "name", label: labels.name, faRequired: true },
                { key: "description", label: t("catalog.products.description"), kind: "textarea", rows: 3 },
                { key: "seoTitle", label: t("catalog.products.seoTitle") },
                { key: "seoDescription", label: t("catalog.products.seoDescription"), kind: "textarea", rows: 2 },
                { key: "slug", label: t("catalog.products.slugEn"), kind: "slug", locales: ["en"] },
              ]}
              fa={{ name, description, seoTitle, seoDescription }}
              en={en}
              onFaChange={(key, value) => {
                if (key === "name") setName(value);
                else if (key === "description") setDescription(value);
                else if (key === "seoTitle") setSeoTitle(value);
                else if (key === "seoDescription") setSeoDescription(value);
              }}
              onEnChange={(key, value) => setEn((prev) => ({ ...prev, [key]: value }))}
            />
          ) : (
            <label className="block space-y-1">
              <span className="text-sm text-gray-700">{labels.name}</span>
              <Input value={name} onChange={(e) => setName(e.target.value)} required />
            </label>
          )}
          {kind === "brand" || kind === "category" ? (
            <div className="grid gap-3 md:grid-cols-2">
              <SerpPreview
                locale="fa"
                title={seoTitle.trim() || name}
                description={seoDescription.trim() || description}
                urlPreview={localizeStorefrontPath(
                  `/${kind === "category" ? "c" : "brand"}/${slug.trim() || "…"}`,
                  "fa",
                )}
              />
              <SerpPreview
                locale="en"
                title={en.seoTitle?.trim() || en.name?.trim() || seoTitle || name}
                description={en.seoDescription?.trim() || en.description?.trim() || seoDescription || description}
                urlPreview={localizeStorefrontPath(
                  `/${kind === "category" ? "c" : "brand"}/${en.slug?.trim() || slug.trim() || "…"}`,
                  "en",
                )}
              />
            </div>
          ) : null}
          <label className="block space-y-1">
            <span className="text-sm text-gray-700">{labels.slug}</span>
            <Input value={slug} onChange={(e) => setSlug(e.target.value)} dir="ltr" />
          </label>
          {kind === "category" ? (
            <label className="block space-y-1">
              <span className="text-sm text-gray-700">{labels.parent}</span>
              <Select
                value={parentId}
                onChange={(e) => setParentId(e.target.value)}
                disabled={Boolean(editingId && parentOptions.every((p) => p.id === editingId))}
              >
                <option value="">{t("catalog.categories.noneParent")}</option>
                {parentOptions
                  .filter((p) => p.id !== editingId)
                  .map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
              </Select>
            </label>
          ) : null}
          {error ? <p className="text-sm text-red-600">{error}</p> : null}
          <div className="flex flex-wrap justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>
              {t("checkout.addressBook.cancel")}
            </Button>
            <Button type="submit" loading={loading}>
              {editingId ? t("catalog.products.save") : labels.add}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
