"use client";
import { useShopI18n } from "@/hooks/use-shop-i18n";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { ChevronDown, ChevronUp, Pencil, Plus, Trash2 } from "lucide-react";
import { CategoryImageField } from "@/components/admin/catalog/category-image-field";

import { adminErrorText, readAdminError } from "@/lib/permissions/permission-labels";
import { isValidMenuHref } from "@/lib/admin/menu-href";
import { mediaUrlFromKey } from "@/lib/media";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { Select } from "@/components/ui/select";
import { useToast } from "@/components/ui/toast";
import type { MenuLinkOption } from "@/components/admin/menus/menus-admin-panel";
import { LocalizedFields } from "@/components/admin/localized-fields";
import { EnStatusBadge } from "@/components/admin/en-status-badge";
import { useAdminBilingual } from "@/components/admin/admin-store-locale-provider";
import { enFieldsFromRows } from "@/lib/admin/client-translations";
import type { EnCompletenessStatus } from "@/lib/admin/localized-content";

const BANNER_FORM_ID = "banner-admin-form";

export type BannerRow = {
  id: string;
  title: string;
  translations?: Array<{ locale: string; title: string; subtitle: string | null; ctaLabel: string | null }>;
  subtitle: string | null;
  ctaLabel: string | null;
  imageKey: string;
  mobileImageKey: string | null;
  link: string | null;
  placement: "HERO" | "MID";
  isActive: boolean;
  sortOrder: number;
  startsAt: string | null;
  endsAt: string | null;
  enStatus: EnCompletenessStatus;
};

const FIXED_ROUTE_DEFS = [
  { value: "/search", labelKey: "admin.content.menus.links.search" as const, group: "fixed" as const },
  { value: "/faq", labelKey: "admin.content.menus.links.faq" as const, group: "fixed" as const },
];

type Props = {
  initialBanners: BannerRow[];
  linkOptions: MenuLinkOption[];
};

function flattenOptions(linkOptions: MenuLinkOption[], tr: (key: string) => string): MenuLinkOption[] {
  const fixed: MenuLinkOption[] = FIXED_ROUTE_DEFS.map((r) => ({
    value: r.value,
    label: tr(r.labelKey),
    group: r.group,
  }));
  return [...fixed, ...linkOptions];
}

function findPresetValue(href: string, options: MenuLinkOption[]): string {
  const hit = options.find((o) => o.value === href);
  return hit ? hit.value : "custom";
}

function toLocalInput(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function fromLocalInput(value: string): string | null {
  const v = value.trim();
  if (!v) return null;
  const d = new Date(v);
  if (Number.isNaN(d.getTime())) return null;
  return d.toISOString();
}

export function BannersAdminPanel({ initialBanners, linkOptions }: Props) {
  const { t } = useShopI18n();
  const bilingual = useAdminBilingual();

  const router = useRouter();
  const toast = useToast();
  const allOptions = useMemo(() => flattenOptions(linkOptions, t), [linkOptions, t]);
  const fixedRouteOptions = useMemo(
    () =>
      FIXED_ROUTE_DEFS.map((r) => ({
        value: r.value,
        label: t(r.labelKey),
        group: r.group,
      })),
    [t],
  );
  const [items, setItems] = useState(initialBanners);
  const [editor, setEditor] = useState<BannerRow | null | "new">(null);
  const [title, setTitle] = useState("");
  const [subtitle, setSubtitle] = useState("");
  const [ctaLabel, setCtaLabel] = useState("");
  const [en, setEn] = useState<Record<string, string>>({});
  const [imageKey, setImageKey] = useState("");
  const [mobileImageKey, setMobileImageKey] = useState<string | null>(null);
  const [preset, setPreset] = useState("custom");
  const [customHref, setCustomHref] = useState("");
  const [placement, setPlacement] = useState<"HERO" | "MID">("HERO");
  const [isActive, setIsActive] = useState(true);
  const [startsAt, setStartsAt] = useState("");
  const [endsAt, setEndsAt] = useState("");
  const [saving, setSaving] = useState(false);
  const [reorderSaving, setReorderSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<BannerRow | null>(null);

  useEffect(() => {
    setItems(initialBanners);
  }, [initialBanners]);

  const resolvedHref = preset === "custom" ? customHref.trim() : preset;

  const resetForm = useCallback(() => {
    setTitle("");
    setSubtitle("");
    setCtaLabel("");
    setEn({});
    setImageKey("");
    setMobileImageKey(null);
    setPreset("custom");
    setCustomHref("/search");
    setPlacement("HERO");
    setIsActive(true);
    setStartsAt("");
    setEndsAt("");
    setFormError(null);
  }, []);

  function openCreate() {
    resetForm();
    setEditor("new");
  }

  function openEdit(row: BannerRow) {
    setEditor(row);
    setTitle(row.title);
    setSubtitle(row.subtitle ?? "");
    setCtaLabel(row.ctaLabel ?? "");
    setImageKey(row.imageKey);
    setMobileImageKey(row.mobileImageKey);
    setPreset(row.link ? findPresetValue(row.link, allOptions) : "custom");
    setCustomHref(row.link ?? "");
    setPlacement(row.placement);
    setIsActive(row.isActive);
    setStartsAt(toLocalInput(row.startsAt));
    setEndsAt(toLocalInput(row.endsAt));
    setEn(enFieldsFromRows(row.translations, ["title", "subtitle", "ctaLabel"]));
    setFormError(null);
  }

  function closeEditor() {
    setEditor(null);
    setFormError(null);
  }

  async function persistSort(placement: BannerRow["placement"], ordered: BannerRow[]) {
    setReorderSaving(true);
    try {
      const res = await fetch("/api/admin/banners/sort", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ placement, orderedIds: ordered.map((b) => b.id) }),
      });
      if (!res.ok) {
        toast.show(await readAdminError(res, t("errors.generic")), "error");
        return;
      }
      toast.show(t("admin.content.banners.orderSaved"), "success");
      router.refresh();
    } finally {
      setReorderSaving(false);
    }
  }

  function moveInPlacement(row: BannerRow, dir: -1 | 1) {
    const group = items.filter((b) => b.placement === row.placement).sort((a, b) => a.sortOrder - b.sortOrder);
    const idx = group.findIndex((b) => b.id === row.id);
    const swap = idx + dir;
    if (swap < 0 || swap >= group.length) return;
    const next = [...group];
    [next[idx], next[swap]] = [next[swap]!, next[idx]!];
    const other = items.filter((b) => b.placement !== row.placement);
    const merged = [...other, ...next.map((b, i) => ({ ...b, sortOrder: i }))].sort(
      (a, b) => a.placement.localeCompare(b.placement) || a.sortOrder - b.sortOrder,
    );
    setItems(merged);
    void persistSort(row.placement, next);
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) {
      setFormError(t("admin.content.menus.errors.titleRequired"));
      return;
    }
    if (!imageKey.trim()) {
      setFormError(t("admin.content.banners.errors.imageRequired"));
      return;
    }
    const link = resolvedHref || undefined;
    if (link && !isValidMenuHref(link)) {
      setFormError(t("admin.content.menus.errors.invalidHref"));
      return;
    }
    const startIso = fromLocalInput(startsAt);
    const endIso = fromLocalInput(endsAt);
    if (startIso && endIso && new Date(endIso).getTime() <= new Date(startIso).getTime()) {
      setFormError(t("admin.content.banners.errors.invalidDateRange"));
      return;
    }
    setSaving(true);
    try {
      const payload = {
        title: title.trim(),
        subtitle: subtitle.trim() || null,
        ctaLabel: ctaLabel.trim() || null,
        imageKey: imageKey.trim(),
        mobileImageKey: mobileImageKey?.trim() || undefined,
        link: link || undefined,
        placement,
        isActive,
        startsAt: startIso,
        endsAt: endIso,
        en,
      };
      const res =
        editor && editor !== "new"
          ? await fetch(`/api/admin/banners/${editor.id}`, {
              method: "PATCH",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(payload),
            })
          : await fetch("/api/admin/banners", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ ...payload, sortOrder: items.filter((b) => b.placement === placement).length }),
            });
      if (!res.ok) {
        const j = (await res.json()) as { error?: string };
        setFormError(adminErrorText(j, t("errors.generic")));
        return;
      }
      toast.show(t("admin.content.banners.saved"), "success");
      closeEditor();
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  async function toggleActive(row: BannerRow) {
    const res = await fetch(`/api/admin/banners/${row.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !row.isActive }),
    });
    if (!res.ok) {
      toast.show(await readAdminError(res, t("errors.generic")), "error");
      return;
    }
    toast.show(t("admin.content.banners.saved"), "success");
    router.refresh();
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    const res = await fetch(`/api/admin/banners/${deleteTarget.id}`, { method: "DELETE" });
    if (!res.ok) {
      toast.show(await readAdminError(res, t("errors.generic")), "error");
      return;
    }
    toast.show(t("admin.content.banners.deleted"), "success");
    setDeleteTarget(null);
    router.refresh();
  }

  const heroItems = items.filter((b) => b.placement === "HERO").sort((a, b) => a.sortOrder - b.sortOrder);

  function renderList(rows: BannerRow[]) {
    if (!rows.length) {
      return <p className="text-sm text-gray-600">{t("admin.content.banners.empty")}</p>;
    }
    return (
      <ul className="space-y-2">
        {rows.map((b) => (
          <li key={b.id}>
            <Card className="flex flex-wrap items-center gap-3 p-3">
              <div className="relative h-14 w-24 shrink-0 overflow-hidden rounded-lg bg-gray-100">
                {b.imageKey ? (
                  <Image src={mediaUrlFromKey(b.mobileImageKey ?? b.imageKey)} alt="" fill className="object-cover" sizes="96px" />
                ) : null}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-medium text-gray-900">{b.title}</p>
                  {bilingual ? <EnStatusBadge status={b.enStatus} /> : null}
                </div>
                <p className="truncate text-xs text-gray-500">
                  {b.placement}
                  {b.link ? ` · ${b.link}` : ""}
                  {!b.isActive ? ` · ${t("admin.content.banners.hidden")}` : ""}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-1">
                <Button type="button" variant="secondary" className="min-h-9 min-w-9 px-2" disabled={reorderSaving} onClick={() => moveInPlacement(b, -1)}>
                  <ChevronUp className="h-4 w-4" aria-hidden />
                </Button>
                <Button type="button" variant="secondary" className="min-h-9 min-w-9 px-2" disabled={reorderSaving} onClick={() => moveInPlacement(b, 1)}>
                  <ChevronDown className="h-4 w-4" aria-hidden />
                </Button>
                <Button type="button" variant="secondary" className="min-h-9 min-w-9 px-2" onClick={() => openEdit(b)}>
                  <Pencil className="h-4 w-4" aria-hidden />
                </Button>
                <Button type="button" variant="secondary" className="min-h-9 px-3" onClick={() => void toggleActive(b)}>
                  {b.isActive ? t("admin.content.banners.hide") : t("admin.content.banners.show")}
                </Button>
                <Button type="button" variant="secondary" className="min-h-9 min-w-9 px-2" onClick={() => setDeleteTarget(b)}>
                  <Trash2 className="h-4 w-4" aria-hidden />
                </Button>
              </div>
            </Card>
          </li>
        ))}
      </ul>
    );
  }

  return (
    <div className="space-y-6 text-sm">
      <div className="flex flex-wrap items-center justify-end gap-2">
        <Button type="button" onClick={openCreate}>
          <Plus className="h-4 w-4" aria-hidden />
          {t("admin.content.banners.add")}
        </Button>
      </div>
      {renderList(items.sort((a, b) => a.placement.localeCompare(b.placement) || a.sortOrder - b.sortOrder))}
      {heroItems.length > 0 ? (
        <p className="text-xs text-gray-500">{t("admin.content.banners.heroHint", { count: String(heroItems.length) })}</p>
      ) : null}

      <Modal
        open={!!editor}
        onClose={closeEditor}
        closeLabel={t("checkout.addressBook.cancel")}
        title={editor === "new" ? t("admin.content.banners.add") : t("admin.content.banners.edit")}
        size="xl"
        closeAsIcon
        footer={
          <div className="flex flex-wrap justify-end gap-2">
            <Button type="button" variant="secondary" onClick={closeEditor}>
              {t("checkout.addressBook.cancel")}
            </Button>
            <Button type="submit" form={BANNER_FORM_ID} loading={saving}>
              {t("checkout.addressBook.save")}
            </Button>
          </div>
        }
      >
        <form id={BANNER_FORM_ID} onSubmit={(e) => void onSubmit(e)} className="space-y-4">
          <div className="grid gap-5 md:grid-cols-2 md:items-start md:gap-6">
            <div className="order-2 space-y-4 md:order-1">
              <LocalizedFields
                fields={[
                  { key: "title", label: t("admin.content.banners.fieldTitle"), faRequired: true },
                  { key: "subtitle", label: t("admin.content.banners.fieldSubtitle") },
                  { key: "ctaLabel", label: t("admin.content.banners.fieldCta"), placeholder: t("admin.content.banners.ctaPlaceholder") },
                ]}
                fa={{ title, subtitle, ctaLabel }}
                en={en}
                onFaChange={(key, value) => {
                  if (key === "title") setTitle(value);
                  else if (key === "subtitle") setSubtitle(value);
                  else if (key === "ctaLabel") setCtaLabel(value);
                }}
                onEnChange={(key, value) => setEn((prev) => ({ ...prev, [key]: value }))}
              />
              <label className="block space-y-1">
                <span className="text-sm text-gray-700">{t("admin.content.menus.fieldUrl")}</span>
                <Select
                  value={preset}
                  onChange={(e) => {
                    setPreset(e.target.value);
                    if (e.target.value !== "custom") setCustomHref(e.target.value);
                  }}
                >
                  <option value="custom">{t("admin.content.menus.urlCustom")}</option>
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
                    placeholder="/c/lebas-zanane"
                    dir="ltr"
                    className="font-mono text-start"
                  />
                ) : null}
              </label>
              <label className="block space-y-1">
                <span className="text-sm text-gray-700">{t("admin.content.banners.fieldPlacement")}</span>
                <Select value={placement} onChange={(e) => setPlacement(e.target.value as "HERO" | "MID")}>
                  <option value="HERO">{t("admin.content.banners.placementHero")}</option>
                  <option value="MID">MID</option>
                </Select>
              </label>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block space-y-1" dir="ltr">
                  <span className="text-sm text-gray-700">{t("admin.content.banners.fieldStartsAt")}</span>
                  <Input type="datetime-local" value={startsAt} onChange={(e) => setStartsAt(e.target.value)} />
                </label>
                <label className="block space-y-1" dir="ltr">
                  <span className="text-sm text-gray-700">{t("admin.content.banners.fieldEndsAt")}</span>
                  <Input type="datetime-local" value={endsAt} onChange={(e) => setEndsAt(e.target.value)} />
                </label>
              </div>
              <p className="text-xs leading-relaxed text-gray-500">{t("admin.content.banners.dateRangeHint")}</p>
              <label className="flex items-start gap-2 text-sm leading-snug text-gray-700">
                <input
                  type="checkbox"
                  className="mt-0.5"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                />
                {t("admin.content.menus.fieldActive")}
              </label>
            </div>
            <div className="order-1 md:order-2 md:border-s md:border-gray-100 md:ps-6">
              <CategoryImageField
                layout="modal"
                uploadTarget="banner"
                imageKey={imageKey || null}
                fieldLabel={t("admin.content.banners.fieldImage")}
                onImageKeyChange={(key) => setImageKey(key ?? "")}
                onBannerUploaded={(keys) => setMobileImageKey(keys?.mobileImageKey ?? null)}
              />
            </div>
          </div>
          {formError ? <p className="text-sm text-red-600">{formError}</p> : null}
        </form>
      </Modal>

      <Modal
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        closeLabel={t("checkout.addressBook.cancel")}
        title={t("admin.content.banners.delete")}
      >
        <p className="text-sm text-gray-700">
          {t("admin.content.banners.confirmDelete", { name: deleteTarget?.title ?? "" })}
        </p>
        <div className="mt-4 flex justify-end gap-2">
          <Button type="button" variant="secondary" onClick={() => setDeleteTarget(null)}>
            {t("checkout.addressBook.cancel")}
          </Button>
          <Button type="button" variant="danger" onClick={() => void confirmDelete()}>
            {t("admin.content.banners.delete")}
          </Button>
        </div>
      </Modal>
    </div>
  );
}