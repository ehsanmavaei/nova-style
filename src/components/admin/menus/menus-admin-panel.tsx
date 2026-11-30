"use client";
import { useShopI18n } from "@/hooks/use-shop-i18n";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { ChevronDown, ChevronUp, GripVertical, Pencil, Plus, Trash2 } from "lucide-react";

import { adminErrorText, readAdminError } from "@/lib/permissions/permission-labels";
import { isValidMenuHref } from "@/lib/admin/menu-href";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { Select } from "@/components/ui/select";
import { useToast } from "@/components/ui/toast";
import { StaleWhileLoading } from "@/components/ui/stale-while-loading";
import { LocalizedFields } from "@/components/admin/localized-fields";
import { enFieldsFromRows } from "@/lib/admin/client-translations";

export type MenuItemRow = {
  id: string;
  label: string;
  href: string;
  parentId: string | null;
  sortOrder: number;
  isActive: boolean;
  children: MenuItemRow[];
};

export type MenuRow = {
  id: string;
  name: string;
  location: "HEADER" | "FOOTER";
  items: MenuItemRow[];
};

export type MenuLinkOption = { value: string; label: string; group: string };

const FIXED_ROUTE_DEFS = [
  { value: "/search", labelKey: "admin.content.menus.links.search" as const, group: "fixed" as const },
  { value: "/faq", labelKey: "admin.content.menus.links.faq" as const, group: "fixed" as const },
];

function fixedRoutes(tr: (key: string) => string): MenuLinkOption[] {
  return FIXED_ROUTE_DEFS.map((r) => ({ value: r.value, label: tr(r.labelKey), group: r.group }));
}

type Props = {
  initialMenus: MenuRow[];
  linkOptions: MenuLinkOption[];
};

type EditorState = {
  item: MenuItemRow | null;
  menuId: string;
  parentId: string | null;
  isGroup: boolean;
};

function flattenOptions(linkOptions: MenuLinkOption[], tr: (key: string) => string): MenuLinkOption[] {
  return [...fixedRoutes(tr), ...linkOptions];
}

function findPresetValue(href: string, options: MenuLinkOption[]): string {
  if (href === "#") return "#";
  const hit = options.find((o) => o.value === href);
  return hit ? hit.value : "custom";
}

export function MenusAdminPanel({ initialMenus, linkOptions }: Props) {
  const { t } = useShopI18n();

  const router = useRouter();
  const toast = useToast();
  const [menus, setMenus] = useState(initialMenus);
  const allOptions = useMemo(() => flattenOptions(linkOptions, t), [linkOptions, t]);
  const fixedRouteOptions = useMemo(() => fixedRoutes(t), [t]);

  useEffect(() => {
    setMenus(initialMenus);
  }, [initialMenus]);

  const [editor, setEditor] = useState<EditorState | null>(null);
  const [label, setLabel] = useState("");
  const [en, setEn] = useState<Record<string, string>>({});
  const [preset, setPreset] = useState("custom");
  const [customHref, setCustomHref] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [saving, setSaving] = useState(false);
  const [reorderSaving, setReorderSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [dragId, setDragId] = useState<string | null>(null);

  const resolvedHref = preset === "#" ? "#" : preset === "custom" ? customHref.trim() : preset;

  function openCreate(menuId: string, parentId: string | null, asGroup: boolean) {
    setEditor({ item: null, menuId, parentId, isGroup: asGroup });
    setLabel("");
    setEn({});
    setPreset(asGroup ? "#" : "custom");
    setCustomHref("/");
    setIsActive(true);
    setFormError(null);
  }

  async function openEdit(menuId: string, item: MenuItemRow) {
    setEditor({ item, menuId, parentId: item.parentId, isGroup: item.href === "#" && !item.parentId });
    setLabel(item.label);
    setEn({});
    setPreset(findPresetValue(item.href, allOptions));
    setCustomHref(item.href);
    setIsActive(item.isActive);
    setFormError(null);
    try {
      const res = await fetch(`/api/admin/menus/items/${item.id}`);
      if (res.ok) {
        const j = (await res.json()) as {
          item?: { translations?: Array<{ locale: string; label: string }> };
        };
        if (j.item?.translations) {
          setEn(enFieldsFromRows(j.item.translations, ["label"]));
        }
      }
    } catch {
      /* noop */
    }
  }

  function closeEditor() {
    setEditor(null);
    setFormError(null);
  }

  async function persistSort(menuId: string, orderedIds: string[]) {
    setReorderSaving(true);
    const res = await fetch(`/api/admin/menus/${menuId}/items/sort`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderedIds }),
    });
    try {
      if (!res.ok) {
        toast.show(await readAdminError(res, t("errors.generic")), "error");
        return false;
      }
      toast.show(t("admin.content.menus.orderSaved"), "success");
      router.refresh();
      return true;
    } finally {
      setReorderSaving(false);
    }
  }

  const reorderSiblings = useCallback(
    async (menuId: string, siblings: MenuItemRow[], fromIndex: number, toIndex: number, parentId: string | null) => {
      if (fromIndex === toIndex || fromIndex < 0 || toIndex < 0 || fromIndex >= siblings.length) return;
      const next = [...siblings];
      const [row] = next.splice(fromIndex, 1);
      next.splice(toIndex, 0, row!);
      setMenus((prev) =>
        prev.map((m) => {
          if (m.id !== menuId) return m;
          return updateMenuItems(m, next, parentId);
        }),
      );
      await persistSort(
        menuId,
        next.map((s) => s.id),
      );
    },
    [],
  );

  function updateMenuItems(menu: MenuRow, newSiblings: MenuItemRow[], parentId: string | null): MenuRow {
    if (parentId === null) {
      return { ...menu, items: newSiblings };
    }
    return {
      ...menu,
      items: menu.items.map((root) => ({
        ...root,
        children: root.id === parentId ? newSiblings : root.children,
      })),
    };
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!editor) return;
    const trimmedLabel = label.trim();
    if (!trimmedLabel) {
      setFormError(t("admin.content.menus.errors.titleRequired"));
      return;
    }
    const href = editor.isGroup ? "#" : resolvedHref;
    if (!isValidMenuHref(href)) {
      setFormError(t("admin.content.menus.errors.invalidHref"));
      return;
    }
    setSaving(true);
    setFormError(null);
    try {
      if (editor.item) {
        const res = await fetch(`/api/admin/menus/items/${editor.item.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ label: trimmedLabel, href, isActive, en }),
        });
        if (!res.ok) {
          const j = (await res.json()) as { error?: string };
          setFormError(adminErrorText(j, t("errors.generic")));
          return;
        }
        toast.show(t("admin.content.menus.saved"), "success");
      } else {
        const res = await fetch(`/api/admin/menus/${editor.menuId}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            label: trimmedLabel,
            href,
            parentId: editor.parentId,
            isActive,
            en,
          }),
        });
        if (!res.ok) {
          const j = (await res.json()) as { error?: string };
          setFormError(adminErrorText(j, t("errors.generic")));
          return;
        }
        toast.show(t("admin.content.menus.saved"), "success");
      }
      closeEditor();
      router.refresh();
    } catch {
      toast.show(t("errors.generic"), "error");
    } finally {
      setSaving(false);
    }
  }

  async function toggleVisible(item: MenuItemRow) {
    try {
      const res = await fetch(`/api/admin/menus/items/${item.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !item.isActive }),
      });
      if (!res.ok) {
        toast.show(await readAdminError(res, t("errors.generic")), "error");
        return;
      }
      toast.show(t("admin.content.menus.saved"), "success");
      router.refresh();
    } catch {
      toast.show(t("errors.generic"), "error");
    }
  }

  async function removeItem(item: MenuItemRow, childCount: number) {
    const msg =
      childCount > 0
        ? t("admin.content.menus.confirmDeleteGroup", { name: item.label, count: String(childCount) })
        : t("admin.content.menus.confirmDelete", { name: item.label });
    if (!window.confirm(msg)) return;
    try {
      const res = await fetch(`/api/admin/menus/items/${item.id}`, { method: "DELETE" });
      if (!res.ok) {
        toast.show(await readAdminError(res, t("errors.generic")), "error");
        return;
      }
      toast.show(t("admin.content.menus.deleted"), "success");
      router.refresh();
    } catch {
      toast.show(t("errors.generic"), "error");
    }
  }

  function renderItemRow(menu: MenuRow, item: MenuItemRow, siblings: MenuItemRow[], depth: number, parentId: string | null) {
    const index = siblings.findIndex((s) => s.id === item.id);
    const isGroup = item.href === "#" && depth === 0;
    return (
      <li key={item.id} className="space-y-2">
        <div
          className={`flex flex-wrap items-center gap-2 rounded-lg border border-gray-200 bg-white p-2 ${!item.isActive ? "opacity-60" : ""}`}
          draggable
          onDragStart={() => setDragId(item.id)}
          onDragOver={(e) => e.preventDefault()}
          onDrop={() => {
            if (!dragId || dragId === item.id) return;
            const from = siblings.findIndex((s) => s.id === dragId);
            const to = index;
            void reorderSiblings(menu.id, siblings, from, to, parentId);
            setDragId(null);
          }}
        >
          <GripVertical className="h-4 w-4 shrink-0 cursor-grab text-gray-400" aria-hidden />
          <span className="min-w-0 flex-1 text-sm font-medium text-gray-900">{item.label}</span>
          <code className="hidden max-w-[10rem] truncate text-xs text-gray-500 sm:inline">{item.href}</code>
          <span className="text-xs text-gray-500">{item.isActive ? t("admin.content.menus.visible") : t("admin.content.menus.hidden")}</span>
          <ReorderButtons
            disableUp={index <= 0}
            disableDown={index >= siblings.length - 1}
            onUp={() => void reorderSiblings(menu.id, siblings, index, index - 1, parentId)}
            onDown={() => void reorderSiblings(menu.id, siblings, index, index + 1, parentId)}
          />
          <Button type="button" variant="ghost" className="min-h-9 px-2 py-1 text-xs" onClick={() => toggleVisible(item)}>
            {item.isActive ? t("admin.content.menus.hide") : t("admin.content.menus.show")}
          </Button>
          <Button
            type="button"
            variant="ghost"
            className="min-h-9 min-w-9 px-2"
            aria-label={t("admin.content.menus.edit")}
            onClick={() => openEdit(menu.id, item)}
          >
            <Pencil className="h-4 w-4" aria-hidden />
          </Button>
          <Button
            type="button"
            variant="ghost"
            className="min-h-9 min-w-9 px-2 text-red-700 hover:bg-red-50"
            onClick={() => void removeItem(item, item.children.length)}
          >
            <Trash2 className="h-4 w-4" aria-hidden />
          </Button>
          {isGroup ? (
            <Button type="button" variant="secondary" className="min-h-9 gap-1 px-2 text-xs" onClick={() => openCreate(menu.id, item.id, false)}>
              <Plus className="h-3.5 w-3.5" aria-hidden />
              {t("admin.content.menus.addChild")}
            </Button>
          ) : null}
        </div>
        {item.children.length > 0 ? (
          <ul className="space-y-2 border-s-2 border-gray-100 ps-4">
            {item.children.map((c) => renderItemRow(menu, c, item.children, depth + 1, item.id))}
          </ul>
        ) : null}
      </li>
    );
  }

  return (
    <StaleWhileLoading loading={reorderSaving} className="space-y-8">
      {menus.map((menu) => (
        <section key={menu.id} className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-semibold text-gray-900">
                {menu.name}{" "}
                <span className="text-sm font-normal text-gray-500">
                  ({menu.location === "HEADER" ? t("admin.content.menus.header") : t("admin.content.menus.footer")})
                </span>
              </h2>
              <p className="text-sm text-gray-600">{t("admin.content.menus.sectionHint")}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              {menu.location === "FOOTER" ? (
                <Button type="button" variant="secondary" onClick={() => openCreate(menu.id, null, true)}>
                  {t("admin.content.menus.addGroup")}
                </Button>
              ) : null}
              <Button type="button" onClick={() => openCreate(menu.id, null, false)}>
                {t("admin.content.menus.addLink")}
              </Button>
            </div>
          </div>
          <Card className="p-4">
            {menu.items.length === 0 ? (
              <p className="text-sm text-gray-500">{t("admin.content.menus.empty")}</p>
            ) : (
              <ul className="space-y-2">{menu.items.map((item) => renderItemRow(menu, item, menu.items, 0, null))}</ul>
            )}
          </Card>
        </section>
      ))}

      <Modal
        open={!!editor}
        onClose={closeEditor}
        closeLabel={t("checkout.addressBook.cancel")}
        title={editor?.item ? t("admin.content.menus.edit") : t("admin.content.menus.addLink")}
      >
        <form onSubmit={(e) => void onSubmit(e)} className="space-y-4 text-sm">
          <label className="block space-y-1">
            <LocalizedFields
              fields={[{ key: "label", label: t("admin.content.menus.fieldTitle"), faRequired: true }]}
              fa={{ label }}
              en={en}
              onFaChange={(_, value) => setLabel(value)}
              onEnChange={(key, value) => setEn((prev) => ({ ...prev, [key]: value }))}
            />
          </label>
          {editor?.isGroup ? (
            <p className="rounded-lg bg-gray-50 px-3 py-2 text-gray-600">{t("admin.content.menus.groupHint")}</p>
          ) : (
            <label className="block space-y-1">
              <span className="font-medium text-gray-800">{t("admin.content.menus.fieldUrl")}</span>
              <Select
                value={preset}
                onChange={(e) => {
                  setPreset(e.target.value);
                  if (e.target.value !== "custom" && e.target.value !== "#") {
                    setCustomHref(e.target.value);
                  }
                }}
              >
                <option value="custom">{t("admin.content.menus.urlCustom")}</option>
                {editor?.parentId || editor?.item?.parentId ? null : (
                  <option value="#">{t("admin.content.menus.urlGroup")}</option>
                )}
                <optgroup label={t("admin.content.menus.links.fixedGroup")}>
                  {fixedRouteOptions.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </optgroup>
                <optgroup label={t("admin.content.menus.links.categoriesGroup")}>
                  {linkOptions
                    .filter((o) => o.group === "category")
                    .map((o) => (
                      <option key={o.value} value={o.value}>
                        {o.label}
                      </option>
                    ))}
                </optgroup>
                <optgroup label={t("admin.content.menus.links.pagesGroup")}>
                  {linkOptions
                    .filter((o) => o.group === "page")
                    .map((o) => (
                      <option key={o.value} value={o.value}>
                        {o.label}
                      </option>
                    ))}
                </optgroup>
              </Select>
              {preset === "custom" ? (
                <Input
                  value={customHref}
                  onChange={(e) => setCustomHref(e.target.value)}
                  placeholder="/page/contact"
                  dir="ltr"
                  className="font-mono text-start"
                />
              ) : null}
            </label>
          )}
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} className="h-4 w-4 rounded border-gray-300" />
            <span>{t("admin.content.menus.fieldActive")}</span>
          </label>
          {formError ? <p className="text-sm text-red-600">{formError}</p> : null}
          <div className="flex flex-wrap justify-end gap-2">
            <Button type="button" variant="secondary" onClick={closeEditor}>
              {t("checkout.addressBook.cancel")}
            </Button>
            <Button type="submit" loading={saving}>
              {t("checkout.addressBook.save")}
            </Button>
          </div>
        </form>
      </Modal>
    </StaleWhileLoading>
  );
}

function ReorderButtons({
  disableUp,
  disableDown,
  onUp,
  onDown,
}: {
  disableUp: boolean;
  disableDown: boolean;
  onUp: () => void;
  onDown: () => void;
}) {
  const { t } = useShopI18n();
  return (
    <div className="flex items-center gap-0.5">
      <button
        type="button"
        className="rounded p-1 text-gray-500 hover:bg-gray-100 disabled:opacity-30"
        disabled={disableUp}
        aria-label={t("admin.content.menus.moveUp")}
        onClick={onUp}
      >
        <ChevronUp className="h-4 w-4" />
      </button>
      <button
        type="button"
        className="rounded p-1 text-gray-500 hover:bg-gray-100 disabled:opacity-30"
        disabled={disableDown}
        aria-label={t("admin.content.menus.moveDown")}
        onClick={onDown}
      >
        <ChevronDown className="h-4 w-4" />
      </button>
    </div>
  );
}