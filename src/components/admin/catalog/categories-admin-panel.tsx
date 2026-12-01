"use client";
import { useShopI18n } from "@/hooks/use-shop-i18n";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { GripVertical, Pencil, Trash2 } from "lucide-react";
import { CategoryImageField } from "@/components/admin/catalog/category-image-field";

import { adminErrorText, readAdminError } from "@/lib/permissions/permission-labels";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Card } from "@/components/ui/card";
import { Modal } from "@/components/ui/modal";
import { Table, TBody, Td, Th, THead, Tr } from "@/components/ui/table";
import { EmptyState } from "@/components/ui/empty-state";
import { useToast } from "@/components/ui/toast";
import { StaleWhileLoading } from "@/components/ui/stale-while-loading";
import { CATEGORY_LUCIDE_ICON_OPTIONS } from "@/lib/catalog/category-icons";
import { categoryImageThumbUrl } from "@/lib/catalog/category-image-url";
import { normalizeLatinSlugInput } from "@/lib/catalog/slug";
import { MAX_HOME_CATEGORY_CARDS } from "@/lib/catalog/category-home-cards";
import { LocalizedFields } from "@/components/admin/localized-fields";
import { EnStatusBadge } from "@/components/admin/en-status-badge";
import { enFieldsFromRows } from "@/lib/admin/client-translations";
import type { EnCompletenessStatus } from "@/lib/admin/localized-content";
import { useAdminBilingual } from "@/components/admin/admin-store-locale-provider";

export type CategoryAdminRow = {
  id: string;
  name: string;
  slug: string;
  parentId: string | null;
  parentName: string | null;
  sortOrder: number;
  imageKey: string | null;
  iconName: string | null;
  showInHomeStripWhenEmpty: boolean;
  showInHomeCards: boolean;
  isActive: boolean;
  enStatus: EnCompletenessStatus;
};

type ParentOption = { id: string; name: string };

type Props = {
  initialRows: CategoryAdminRow[];
  parentOptions: ParentOption[];
};

export function CategoriesAdminPanel({ initialRows, parentOptions }: Props) {
  const { t } = useShopI18n();
  const bilingual = useAdminBilingual();

  const router = useRouter();
  const toast = useToast();
  const [rows, setRows] = useState(initialRows);

  useEffect(() => {
    setRows(initialRows);
  }, [initialRows]);
  const [dragId, setDragId] = useState<string | null>(null);
  const [reorderSaving, setReorderSaving] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [seoTitle, setSeoTitle] = useState("");
  const [seoDescription, setSeoDescription] = useState("");
  const [en, setEn] = useState<Record<string, string>>({});
  const [slug, setSlug] = useState("");
  const [parentId, setParentId] = useState("");
  const [sortOrder, setSortOrder] = useState(0);
  const [iconName, setIconName] = useState("");
  const [showWhenEmpty, setShowWhenEmpty] = useState(false);
  const [showInHomeCards, setShowInHomeCards] = useState(false);
  const [isActive, setIsActive] = useState(true);
  const [imageKey, setImageKey] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const persistOrder = useCallback(
    async (ordered: CategoryAdminRow[]) => {
      setReorderSaving(true);
      try {
        const res = await fetch("/api/admin/categories/reorder", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ order: ordered.map((r) => r.id) }),
        });
        if (!res.ok) {
          toast.show(await readAdminError(res, t("errors.generic")), "error");
          setRows(initialRows);
          return;
        }
        toast.show(t("catalog.categories.orderSaved"), "success");
        router.refresh();
      } catch {
        toast.show(t("errors.generic"), "error");
        setRows(initialRows);
      } finally {
        setReorderSaving(false);
      }
    },
    [initialRows, router, toast],
  );

  function reorderLocal(draggedId: string, targetId: string) {
    if (draggedId === targetId) return;
    setRows((prev) => {
      const from = prev.findIndex((r) => r.id === draggedId);
      const to = prev.findIndex((r) => r.id === targetId);
      if (from < 0 || to < 0) return prev;
      const next = [...prev];
      const [item] = next.splice(from, 1);
      next.splice(to, 0, item!);
      void persistOrder(next);
      return next.map((r, i) => ({ ...r, sortOrder: i }));
    });
  }

  function openCreate() {
    setEditingId(null);
    setName("");
    setDescription("");
    setSeoTitle("");
    setSeoDescription("");
    setEn({});
    setSlug("");
    setParentId("");
    setSortOrder(rows.length);
    setIconName("");
    setShowWhenEmpty(false);
    setShowInHomeCards(false);
    setIsActive(true);
    setImageKey(null);
    setError(null);
    setModalOpen(true);
  }

  async function openEdit(row: CategoryAdminRow) {
    setEditingId(row.id);
    setName(row.name);
    setDescription("");
    setSeoTitle("");
    setSeoDescription("");
    setEn({});
    setSlug(normalizeLatinSlugInput(row.slug));
    setParentId(row.parentId ?? "");
    setSortOrder(row.sortOrder);
    setIconName(row.iconName ?? "");
    setShowWhenEmpty(row.showInHomeStripWhenEmpty);
    setShowInHomeCards(row.showInHomeCards);
    setIsActive(row.isActive);
    setImageKey(row.imageKey);
    setError(null);
    setModalOpen(true);
    try {
      const res = await fetch(`/api/admin/categories/${row.id}`);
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
      /* keep base row fields */
    }
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    if (showInHomeCards) {
      const others = rows.filter((r) => r.showInHomeCards && r.id !== editingId).length;
      if (others >= MAX_HOME_CATEGORY_CARDS) {
        toast.show(t("catalog.errors.homeCardsLimit"), "error");
        setLoading(false);
        return;
      }
    }
    const body: Record<string, unknown> = {
      name,
      description,
      slug: slug.trim() || undefined,
      parentId: parentId ? parentId : null,
      sortOrder,
      iconName: iconName || null,
      showInHomeStripWhenEmpty: showWhenEmpty,
      showInHomeCards,
      isActive,
      seoTitle: seoTitle || null,
      seoDescription: seoDescription || null,
      en,
    };
    try {
      const res = await fetch(editingId ? `/api/admin/categories/${editingId}` : "/api/admin/categories", {
        method: editingId ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!res.ok) {
        const j = (await res.json()) as { error?: string };
        setError(adminErrorText(j, t("errors.generic")));
        return;
      }
      const j = (await res.json()) as { item?: { id: string } };
      toast.show(t("catalog.categories.saved"), "success");
      if (!editingId && j.item?.id) {
        setEditingId(j.item.id);
        router.refresh();
        return;
      }
      setModalOpen(false);
      router.refresh();
    } catch {
      setError(t("errors.generic"));
    } finally {
      setLoading(false);
    }
  }

  async function onDelete(row: CategoryAdminRow) {
    if (!window.confirm(t("catalog.categories.confirmDelete", { name: row.name }))) return;
    try {
      const res = await fetch(`/api/admin/categories/${row.id}`, { method: "DELETE" });
      if (!res.ok) {
        toast.show(await readAdminError(res, t("errors.generic")), "error");
        return;
      }
      toast.show(t("catalog.categories.deleted"), "success");
      setRows((prev) => prev.filter((r) => r.id !== row.id));
      router.refresh();
    } catch {
      toast.show(t("errors.generic"), "error");
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-gray-600">{t("catalog.categories.stripOrderHint")}</p>
        <Button type="button" onClick={openCreate}>
          {t("catalog.categories.add")}
        </Button>
      </div>

      {rows.length === 0 ? (
        <EmptyState title={t("catalog.categories.empty")} action={<Button onClick={openCreate}>{t("catalog.categories.add")}</Button>} />
      ) : (
        <StaleWhileLoading loading={reorderSaving}>
        <Card className="overflow-hidden p-0">
          <div className="overflow-x-auto">
            <Table className="rounded-none shadow-none ring-0">
              <THead>
                <Tr>
                  <Th className="w-10" aria-hidden>
                    {" "}
                  </Th>
                  <Th className="w-16">{t("catalog.categories.thumb")}</Th>
                  <Th>{t("catalog.categories.name")}</Th>
                  <Th>{t("catalog.categories.slug")}</Th>
                  <Th>{t("catalog.categories.parent")}</Th>
                  <Th className="w-16">{t("catalog.categories.sortOrder")}</Th>
                  {bilingual ? <Th>{t("admin.localized.tabEn")}</Th> : null}
                  <Th className="w-28">{t("catalog.products.rowActions")}</Th>
                </Tr>
              </THead>
              <TBody>
                {rows.map((row) => {
                  const thumb = categoryImageThumbUrl(row.imageKey);
                  return (
                    <Tr
                      key={row.id}
                      draggable={!reorderSaving}
                      onDragStart={() => setDragId(row.id)}
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={() => {
                        if (dragId) reorderLocal(dragId, row.id);
                        setDragId(null);
                      }}
                      onDragEnd={() => setDragId(null)}
                      className={dragId === row.id ? "opacity-50" : undefined}
                    >
                      <Td>
                        <GripVertical className="h-4 w-4 cursor-grab text-gray-400" aria-hidden />
                      </Td>
                      <Td>
                        {thumb ? (
                          <Image src={thumb} alt="" width={40} height={40} className="h-10 w-10 rounded-lg object-cover ring-1 ring-gray-100" />
                        ) : (
                          <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-gray-100 text-xs text-gray-400">
                            —
                          </span>
                        )}
                      </Td>
                      <Td>{row.name}</Td>
                      <Td>
                        <span dir="ltr">{row.slug}</span>
                      </Td>
                      <Td>{row.parentName ?? "—"}</Td>
                      <Td>{row.sortOrder}</Td>
                      {bilingual ? (
                        <Td>
                          <EnStatusBadge status={row.enStatus} />
                        </Td>
                      ) : null}
                      <Td>
                        <div className="flex gap-1">
                          <button type="button" className="btn-icon" aria-label={t("catalog.categories.edit")} onClick={() => openEdit(row)}>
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
                  );
                })}
              </TBody>
            </Table>
          </div>
        </Card>
        </StaleWhileLoading>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? t("catalog.categories.edit") : t("catalog.categories.add")}
        closeLabel={t("checkout.addressBook.cancel")}
        size="wide"
        closeAsIcon
        footer={
          <div className="flex flex-wrap justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>
              {t("checkout.addressBook.cancel")}
            </Button>
            <Button type="submit" form="category-admin-form" loading={loading}>
              {editingId ? t("catalog.products.save") : t("catalog.categories.add")}
            </Button>
          </div>
        }
      >
        <form id="category-admin-form" className="space-y-4" onSubmit={onSubmit}>
          <LocalizedFields
            fields={[
              { key: "name", label: t("catalog.categories.name"), faRequired: true },
              { key: "description", label: t("catalog.products.description"), kind: "textarea", rows: 3 },
              { key: "seoTitle", label: t("catalog.products.seoTitle"), kind: "input" },
              { key: "seoDescription", label: t("catalog.products.seoDescription"), kind: "textarea", rows: 2 },
              { key: "slug", label: t("catalog.products.slugEn"), kind: "slug", locales: ["en"] },
            ]}
            fa={{
              name,
              description,
              seoTitle,
              seoDescription,
            }}
            en={en}
            onFaChange={(key, value) => {
              if (key === "name") setName(value);
              else if (key === "description") setDescription(value);
              else if (key === "seoTitle") setSeoTitle(value);
              else if (key === "seoDescription") setSeoDescription(value);
            }}
            onEnChange={(key, value) => setEn((prev) => ({ ...prev, [key]: value }))}
          />
          <div className="grid gap-5 md:grid-cols-2 md:gap-6">
            <div className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block space-y-1">
                  <span className="text-sm text-gray-700">{t("catalog.categories.slug")}</span>
                  <Input
                    value={slug}
                    onChange={(e) => setSlug(normalizeLatinSlugInput(e.target.value))}
                    dir="ltr"
                    className="lowercase"
                    autoCapitalize="off"
                    autoCorrect="off"
                    spellCheck={false}
                  />
                  <span className="block text-xs text-gray-500">{t("catalog.categories.slugHint")}</span>
                </label>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block space-y-1">
                  <span className="text-sm text-gray-700">{t("catalog.categories.parent")}</span>
                  <Select value={parentId} onChange={(e) => setParentId(e.target.value)}>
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
                <label className="block space-y-1">
                  <span className="text-sm text-gray-700">{t("catalog.categories.sortOrder")}</span>
                  <Input
                    type="number"
                    value={sortOrder}
                    onChange={(e) => setSortOrder(Number.parseInt(e.target.value, 10) || 0)}
                  />
                </label>
              </div>
              <label className="block space-y-1">
                <span className="text-sm text-gray-700">{t("catalog.categories.icon")}</span>
                <Select value={iconName} onChange={(e) => setIconName(e.target.value)}>
                  <option value="">{t("catalog.categories.iconAuto")}</option>
                  {CATEGORY_LUCIDE_ICON_OPTIONS.map((o) => (
                    <option key={o.id} value={o.id}>
                      {t(o.labelKey as never)}
                    </option>
                  ))}
                </Select>
              </label>
              <label className="flex items-start gap-2 text-sm leading-snug text-gray-700">
                <input
                  type="checkbox"
                  className="mt-0.5"
                  checked={showWhenEmpty}
                  onChange={(e) => setShowWhenEmpty(e.target.checked)}
                />
                {t("catalog.categories.showWhenEmpty")}
              </label>
              <label className="flex items-start gap-2 text-sm leading-snug text-gray-700">
                <input
                  type="checkbox"
                  className="mt-0.5"
                  checked={showInHomeCards}
                  onChange={(e) => setShowInHomeCards(e.target.checked)}
                />
                {t("catalog.categories.showInHomeCards")}
              </label>
              <label className="flex items-start gap-2 text-sm leading-snug text-gray-700">
                <input
                  type="checkbox"
                  className="mt-0.5"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                />
                {t("catalog.categories.isActive")}
              </label>
            </div>
            <div className="md:border-s md:border-gray-100 md:ps-6">
              <CategoryImageField
                layout="modal"
                categoryId={editingId}
                imageKey={imageKey}
                onImageKeyChange={(key) => {
                  setImageKey(key);
                  router.refresh();
                }}
              />
            </div>
          </div>
          {error ? <p className="text-sm text-red-600">{error}</p> : null}
        </form>
      </Modal>
    </div>
  );
}