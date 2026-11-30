"use client";
import { useShopI18n } from "@/hooks/use-shop-i18n";

import Link from "next/link";
import { ProductStatus } from "@prisma/client";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { adminErrorText, readAdminError } from "@/lib/permissions/permission-labels";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { ProductImagesEditor } from "@/components/admin/catalog/product-images-editor";
import {
  ProductVariantsEditor,
  type VariantRow,
} from "@/components/admin/catalog/product-variants-editor";
import type { ProductImageRow } from "@/lib/catalog/admin-product-image";
import { imagesPropsSignature } from "@/lib/catalog/admin-product-image";
import {
  PRODUCT_STATUS_OPTIONS,
  productStatusHint,
  productStatusLabel,
} from "@/lib/admin/status-labels";
import {
  isValidProductSlug,
  productSlugPreviewPath,
  slugFromProductName,
} from "@/lib/catalog/product-slug";
import { defaultVariantSku } from "@/lib/catalog/variant-sku";
import {
  firstInvalidFocusTarget,
  productFormChecks,
  productFormTabErrors,
  type FocusTarget,
  type ProductFormCheckKey,
} from "@/lib/admin/product-form-validation";
import { useToast } from "@/components/ui/toast";
import { LocalizedFields } from "@/components/admin/localized-fields";
import { ProductSpecsEditor } from "@/components/admin/catalog/product-specs-editor";
import { SerpPreview } from "@/components/admin/serp-preview";
import { localizeStorefrontPath } from "@/lib/i18n/storefront-path";

type TabId = "general" | "variants" | "images";

type CategoryOption = { id: string; name: string };
type BrandOption = { id: string; name: string };

export type ProductFormInitial = {
  id?: string;
  name: string;
  slug: string;
  primaryCategoryId: string;
  brandId: string | null;
  status: ProductStatus;
  scheduledAt?: string | null;
  shortDescription: string;
  description: string;
  seoTitle: string;
  seoDescription: string;
  en: Record<string, string>;
  variants: VariantRow[];
  images?: ProductImageRow[];
};

type Props = {
  categories: CategoryOption[];
  brands: BrandOption[];
  initial: ProductFormInitial;
};

function serializeFormCore(f: ProductFormInitial) {
  return JSON.stringify({
    name: f.name,
    slug: f.slug,
    primaryCategoryId: f.primaryCategoryId,
    brandId: f.brandId,
    status: f.status,
    scheduledAt: f.scheduledAt ?? null,
    shortDescription: f.shortDescription,
    description: f.description,
    seoTitle: f.seoTitle,
    seoDescription: f.seoDescription,
    en: f.en,
    variants: f.variants.map((v) => ({
      id: v.id,
      sku: v.sku,
      price: v.price,
      salePrice: v.salePrice,
      onHand: v.onHand,
    })),
  });
}

function toDatetimeLocalValue(iso: string | null | undefined): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function RequiredLabel({ children }: { children: string }) {
  const { t } = useShopI18n();
  return (
    <span className="text-sm text-gray-700">
      {children}{" "}
      <span className="text-red-600" title={t("catalog.products.requiredMark")} aria-hidden>
        *
      </span>
    </span>
  );
}

function FieldHint({ children }: { children: string }) {
  return <p className="text-xs leading-5 text-gray-500">{children}</p>;
}

function readTabFromHash(): TabId {
  if (typeof window === "undefined") return "general";
  const h = window.location.hash.replace("#", "");
  if (h === "variants" || h === "images" || h === "general") return h;
  return "general";
}

export function ProductForm({ categories, brands, initial }: Props) {
  const { t, locale } = useShopI18n();

  const router = useRouter();
  const [form, setForm] = useState(initial);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<TabId>("general");
  const [savedBaseline, setSavedBaseline] = useState(() => serializeFormCore(initial));
  const [saveAttempted, setSaveAttempted] = useState(false);
  const [blurredFields, setBlurredFields] = useState<Set<string>>(() => new Set());
  const isEdit = Boolean(initial.id);
  const slugTouched = useRef(isEdit);
  const skuTouchedRef = useRef<Set<number>>(new Set());
  const [slugAvailable, setSlugAvailable] = useState<boolean | null>(null);
  const [slugChecking, setSlugChecking] = useState(false);
  const toast = useToast();

  const dirty = useMemo(() => serializeFormCore(form) !== savedBaseline, [form, savedBaseline]);

  const liveTabErrors = useMemo(
    () => productFormTabErrors(form, slugAvailable),
    [form, slugAvailable],
  );

  const checklist = useMemo(
    () => productFormChecks(form, slugAvailable),
    [form, slugAvailable],
  );

  function applyAutoSkus(slug: string, variants: VariantRow[]): VariantRow[] {
    return variants.map((v, i) =>
      skuTouchedRef.current.has(i) ? v : { ...v, sku: defaultVariantSku(slug, i) },
    );
  }

  function markFieldBlurred(fieldKey: string) {
    setBlurredFields((prev) => new Set(prev).add(fieldKey));
  }

  function checklistTarget(key: ProductFormCheckKey): FocusTarget {
    switch (key) {
      case "name":
        return { tab: "general", elementId: "product-name" };
      case "slug":
        return { tab: "general", elementId: "product-slug" };
      case "category":
        return { tab: "general", elementId: "product-category" };
      case "variant":
        return (
          firstInvalidFocusTarget(form, slugAvailable) ?? {
            tab: "variants",
            elementId: "variant-0-price",
          }
        );
    }
  }

  const initialImagesSig = imagesPropsSignature(initial.images ?? []);
  useEffect(() => {
    setForm((f) => ({
      ...f,
      images: initial.images,
    }));
  }, [initial.images, initialImagesSig]);

  useEffect(() => {
    const tab = readTabFromHash();
    setActiveTab(tab);
    if (!window.location.hash) {
      const base = `${window.location.pathname}${window.location.search}`;
      window.history.replaceState(null, "", `${base}#general`);
    }
    const onHash = () => setActiveTab(readTabFromHash());
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  useEffect(() => {
    const slug = form.slug.trim();
    if (!slug) {
      setSlugAvailable(null);
      setSlugChecking(false);
      return;
    }
    if (!isValidProductSlug(slug)) {
      setSlugAvailable(null);
      setSlugChecking(false);
      return;
    }
    const ac = new AbortController();
    setSlugChecking(true);
    const timer = window.setTimeout(() => {
      const qs = new URLSearchParams({ slug });
      if (initial.id) qs.set("excludeId", initial.id);
      void fetch(`/api/admin/products/check-slug?${qs}`, { signal: ac.signal })
        .then((r) => r.json())
        .then((j: { available?: boolean }) => setSlugAvailable(Boolean(j.available)))
        .catch(() => undefined)
        .finally(() => setSlugChecking(false));
    }, 400);
    return () => {
      window.clearTimeout(timer);
      ac.abort();
    };
  }, [form.slug, initial.id]);

  useEffect(() => {
    if (!dirty) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [dirty]);

  const goToTab = useCallback((id: TabId) => {
    setActiveTab(id);
    const base = `${window.location.pathname}${window.location.search}`;
    window.history.replaceState(null, "", `${base}#${id}`);
  }, []);

  const jumpToField = useCallback(
    (target: FocusTarget) => {
      goToTab(target.tab);
      window.setTimeout(() => {
        const el = document.getElementById(target.elementId);
        el?.scrollIntoView({ behavior: "smooth", block: "center" });
        if (el instanceof HTMLElement) {
          el.focus();
        }
      }, 50);
    },
    [goToTab],
  );

  function formIsValid(): boolean {
    const c = productFormChecks(form, slugAvailable);
    const scheduledOk =
      form.status !== ProductStatus.SCHEDULED || Boolean(form.scheduledAt?.trim());
    return c.name && c.slug && c.category && c.variant && scheduledOk;
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setMessage(null);
    setSaveAttempted(true);
    if (!formIsValid()) {
      const c = productFormChecks(form, slugAvailable);
      const missing: string[] = [];
      if (!c.name) missing.push(t("catalog.products.checklistName"));
      if (!c.slug) missing.push(t("catalog.products.checklistSlug"));
      if (!c.category) missing.push(t("catalog.products.checklistCategory"));
      if (!c.variant) missing.push(t("catalog.products.saveMissingVariant"));
      if (form.status === ProductStatus.SCHEDULED && !form.scheduledAt?.trim()) {
        missing.push(t("catalog.products.scheduledAt"));
      }
      toast.show(
        t("catalog.products.saveMissingToast", {
          items: new Intl.ListFormat(locale, { style: "long", type: "conjunction" }).format(missing),
        }),
        "error",
      );
      const target = firstInvalidFocusTarget(form, slugAvailable);
      if (target) jumpToField(target);
      return;
    }
    setLoading(true);
    const url = isEdit ? `/api/admin/products/${initial.id}` : "/api/admin/products";
    const method = isEdit ? "PUT" : "POST";
    try {
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name,
          slug: form.slug,
          primaryCategoryId: form.primaryCategoryId,
          brandId: form.brandId,
          status: form.status,
          scheduledAt:
            form.status === ProductStatus.SCHEDULED && form.scheduledAt
              ? new Date(form.scheduledAt).toISOString()
              : null,
          shortDescription: form.shortDescription,
          description: form.description,
          seoTitle: form.seoTitle || null,
          seoDescription: form.seoDescription || null,
          en: form.en,
          variants: form.variants.map((v) => ({
            id: v.id,
            sku: v.sku,
            price: v.price,
            salePrice: v.salePrice,
            onHand: v.onHand,
          })),
        }),
      });
      const j = (await res.json()) as { error?: string; item?: { id: string } };
      if (!res.ok) {
        setError(adminErrorText(j, t("errors.generic")));
        return;
      }
      setMessage(t("catalog.products.saved"));
      setSavedBaseline(serializeFormCore(form));
      setSaveAttempted(false);
      setBlurredFields(new Set());
      if (!isEdit && j.item?.id) {
        router.push(`/admin/products/${j.item.id}#images`);
      } else {
        router.refresh();
      }
    } catch {
      setError(t("errors.generic"));
    } finally {
      setLoading(false);
    }
  }

  async function onDelete() {
    if (!initial.id) return;
    if (!window.confirm(t("catalog.products.delete"))) return;
    const res = await fetch(`/api/admin/products/${initial.id}`, { method: "DELETE" });
    if (res.ok) router.push("/admin/products");
    else setError(await readAdminError(res, t("errors.generic")));
  }

  async function onDuplicate() {
    if (!initial.id) return;
    const res = await fetch(`/api/admin/products/${initial.id}/duplicate`, { method: "POST" });
    const j = (await res.json()) as { item?: { id: string }; error?: string; message?: string };
    if (res.ok && j.item?.id) router.push(`/admin/products/${j.item.id}`);
    else if (!res.ok) setError(adminErrorText(j, t("errors.generic")));
  }

  function onNavLinkClick(e: React.MouseEvent<HTMLAnchorElement>) {
    if (dirty && !window.confirm(t("catalog.products.leaveWithUnsaved"))) {
      e.preventDefault();
    }
  }

  const tabs: { id: TabId; label: string }[] = [
    { id: "general", label: t("catalog.products.tabGeneral") },
    { id: "variants", label: t("catalog.products.tabVariants") },
    { id: "images", label: t("catalog.products.tabImages") },
  ];

  return (
    <Card className="flex flex-col gap-0 pb-28">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 pb-3">
        <h1 className="text-lg font-semibold text-gray-900">
          {isEdit ? t("catalog.products.edit") : t("catalog.products.new")}
        </h1>
        <Link
          href="/admin/products"
          className="link-soft text-sm"
          onClick={onNavLinkClick}
        >
          {t("admin.nav.products")}
        </Link>
      </div>

      <div
        className="sticky top-0 z-20 -mx-4 border-b border-gray-200 bg-white/95 px-4 py-2 backdrop-blur supports-[backdrop-filter]:bg-white/80"
        role="tablist"
        aria-label={t("catalog.products.edit")}
      >
        <div className="flex flex-wrap gap-1">
          {tabs.map((tab) => {
            const selected = activeTab === tab.id;
            const hasErr = Boolean(liveTabErrors[tab.id]);
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={selected}
                className={`tab-trigger ${
                  selected ? "tab-trigger-active border-b-2 border-[var(--color-primary)]" : "tab-trigger-inactive"
                }`}
                onClick={() => goToTab(tab.id)}
              >
                <span className="inline-flex items-center gap-1.5">
                  {tab.label}
                  {hasErr ? (
                    <span
                      className="inline-block h-2 w-2 rounded-full bg-red-600"
                      aria-label={t("catalog.products.tabHasError")}
                    />
                  ) : null}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <form id="product-form" className="space-y-4 pt-4" onSubmit={onSubmit} noValidate>
        <div role="tabpanel" hidden={activeTab !== "general"} className={activeTab === "general" ? "" : "hidden"}>
          <LocalizedFields
            className="mb-4"
            fields={[
              {
                key: "name",
                label: t("catalog.products.name"),
                faRequired: true,
                htmlId: "product-name",
                placeholder: t("catalog.products.namePlaceholder"),
              },
              { key: "shortDescription", label: t("catalog.products.shortDescription"), kind: "input" },
              {
                key: "description",
                label: t("catalog.products.description"),
                kind: "textarea",
                rows: 6,
              },
              { key: "seoTitle", label: t("catalog.products.seoTitle"), kind: "input" },
              {
                key: "seoDescription",
                label: t("catalog.products.seoDescription"),
                kind: "textarea",
                rows: 3,
              },
              {
                key: "slug",
                label: t("catalog.products.slugEn"),
                kind: "slug",
                locales: ["en"],
              },
            ]}
            fa={{
              name: form.name,
              shortDescription: form.shortDescription,
              description: form.description,
              seoTitle: form.seoTitle,
              seoDescription: form.seoDescription,
            }}
            en={form.en}
            onFaChange={(key, value) => {
              if (key === "name") {
                setForm((f) => {
                  const slug = slugTouched.current ? f.slug : slugFromProductName(value);
                  return {
                    ...f,
                    name: value,
                    slug,
                    variants: applyAutoSkus(slug, f.variants),
                  };
                });
                return;
              }
              setForm((f) => ({ ...f, [key]: value }));
            }}
            onEnChange={(key, value) =>
              setForm((f) => ({
                ...f,
                en: { ...f.en, [key]: value },
              }))
            }
          />
          <div className="mb-4 grid gap-3 md:grid-cols-2">
            <SerpPreview
              locale="fa"
              title={form.seoTitle.trim() || form.name}
              description={form.seoDescription.trim() || form.shortDescription}
              urlPreview={localizeStorefrontPath(productSlugPreviewPath(form.slug), "fa")}
            />
            <SerpPreview
              locale="en"
              title={form.en.seoTitle?.trim() || form.en.name?.trim() || form.seoTitle || form.name}
              description={form.en.seoDescription?.trim() || form.en.shortDescription?.trim() || form.seoDescription || form.shortDescription}
              urlPreview={localizeStorefrontPath(productSlugPreviewPath(form.en.slug?.trim() || form.slug), "en")}
            />
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            <label className="block space-y-1" dir="ltr">
              <RequiredLabel>{t("catalog.products.slug")}</RequiredLabel>
              <Input
                id="product-slug"
                value={form.slug}
                placeholder={t("catalog.products.slugPlaceholder")}
                onChange={(e) => {
                  slugTouched.current = true;
                  const slug = e.target.value;
                  setForm((f) => ({
                    ...f,
                    slug,
                    variants: applyAutoSkus(slug, f.variants),
                  }));
                }}
                onBlur={() => markFieldBlurred("product-slug")}
                required
                aria-invalid={form.slug.trim() !== "" && !isValidProductSlug(form.slug)}
              />
              <FieldHint>{t("catalog.products.slugHelper")}</FieldHint>
              <p className="text-xs text-gray-600" dir="ltr">
                {t("catalog.products.slugPreview", {
                  url: productSlugPreviewPath(form.slug || "…"),
                })}
              </p>
              {form.slug.trim() && !isValidProductSlug(form.slug) ? (
                <p className="text-xs text-red-600" role="alert">
                  {t("catalog.products.slugInvalid")}
                </p>
              ) : null}
              {slugChecking ? <p className="text-xs text-gray-500">…</p> : null}
              {!slugChecking && slugAvailable === false ? (
                <p className="text-xs text-red-600" role="alert">
                  {t("catalog.products.slugTaken")}
                </p>
              ) : null}
            </label>
            <label className="block space-y-1 md:col-span-2">
              <RequiredLabel>{t("catalog.products.category")}</RequiredLabel>
              <select
                id="product-category"
                className="interactive w-full rounded-md border border-gray-200 px-3 py-2 text-sm"
                value={form.primaryCategoryId}
                onChange={(e) => setForm({ ...form, primaryCategoryId: e.target.value })}
                onBlur={() => markFieldBlurred("product-category")}
                required
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="block space-y-1">
              <span className="text-sm text-gray-700">{t("catalog.products.brand")}</span>
              <select
                className="interactive w-full rounded-md border border-gray-200 px-3 py-2 text-sm"
                value={form.brandId ?? ""}
                onChange={(e) => setForm({ ...form, brandId: e.target.value || null })}
              >
                <option value="">—</option>
                {brands.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="block space-y-1 md:col-span-2">
              <span className="text-sm text-gray-700">{t("catalog.products.status")}</span>
              <select
                className="interactive w-full rounded-md border border-gray-200 px-3 py-2 text-sm"
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value as ProductStatus })}
              >
                {PRODUCT_STATUS_OPTIONS.map((s) => (
                  <option key={s} value={s}>
                    {productStatusLabel(s)}
                  </option>
                ))}
              </select>
              <ul className="mt-1 space-y-0.5 text-xs text-gray-500">
                {PRODUCT_STATUS_OPTIONS.map((s) => (
                  <li key={s}>
                    <span className="font-medium text-gray-600">{productStatusLabel(s)}:</span>{" "}
                    {productStatusHint(s)}
                  </li>
                ))}
              </ul>
            </label>
            {form.status === ProductStatus.SCHEDULED ? (
              <label className="block space-y-1 md:col-span-2" dir="ltr">
                <RequiredLabel>{t("catalog.products.scheduledAt")}</RequiredLabel>
                <Input
                  id="product-scheduled-at"
                  type="datetime-local"
                  value={toDatetimeLocalValue(form.scheduledAt ?? null)}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      scheduledAt: e.target.value
                        ? new Date(e.target.value).toISOString()
                        : null,
                    })
                  }
                  required
                />
              </label>
            ) : null}
          </div>
          {isEdit && initial.id ? (
            <div className="mt-6 space-y-2 border-t border-gray-100 pt-4">
              <h2 className="text-sm font-semibold text-gray-800">{t("catalog.products.specsTitle")}</h2>
              <ProductSpecsEditor productId={initial.id} />
            </div>
          ) : null}
        </div>

        <div role="tabpanel" hidden={activeTab !== "variants"} className={activeTab === "variants" ? "" : "hidden"}>
          <ProductVariantsEditor
            variants={form.variants}
            productSlug={form.slug}
            blurredFields={blurredFields}
            saveAttempted={saveAttempted}
            onFieldBlur={markFieldBlurred}
            onSkuManualEdit={(idx) => skuTouchedRef.current.add(idx)}
            onChange={(variants) => setForm((f) => ({ ...f, variants }))}
          />
        </div>

        <div role="tabpanel" hidden={activeTab !== "images"} className={activeTab === "images" ? "" : "hidden"}>
          {isEdit && initial.id ? (
            <ProductImagesEditor
              key={imagesPropsSignature(initial.images ?? [])}
              productId={initial.id}
              initialImages={initial.images ?? []}
            />
          ) : (
            <p className="rounded-xl border border-dashed border-gray-200 bg-gray-50 px-4 py-6 text-sm text-gray-600">
              {t("catalog.products.imagesTabHintNew")}
            </p>
          )}
        </div>

        {error ? <p className="text-sm text-red-600" role="alert">{error}</p> : null}
        {message ? <p className="text-sm text-green-700">{message}</p> : null}
      </form>

      <div className="sticky bottom-0 z-20 -mx-4 mt-4 border-t border-gray-200 bg-white/95 px-4 py-3 shadow-[0_-4px_12px_rgba(0,0,0,0.04)] backdrop-blur supports-[backdrop-filter]:bg-white/90">
        <div className="mb-3 w-full rounded-xl border border-gray-100 bg-gray-50 px-3 py-2">
          <p className="mb-1 text-xs font-semibold text-gray-700">{t("catalog.products.checklistTitle")}</p>
          <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
            {(
              [
                ["name", t("catalog.products.checklistName")],
                ["slug", t("catalog.products.checklistSlug")],
                ["category", t("catalog.products.checklistCategory")],
                ["variant", t("catalog.products.checklistVariant")],
              ] as const
            ).map(([key, label]) => {
              const ok = checklist[key];
              return (
                <li key={key} className="flex items-center gap-1.5">
                  <span className={ok ? "text-emerald-700" : "text-red-600"} aria-hidden>
                    {ok ? "✓" : "✗"}
                  </span>
                  {ok ? (
                    <span className="text-gray-700">{label}</span>
                  ) : (
                    <button
                      type="button"
                      className="link-soft text-start text-gray-800"
                      onClick={() => jumpToField(checklistTarget(key))}
                    >
                      {label}
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          {dirty ? (
            <span className="text-sm font-medium text-amber-800">{t("catalog.products.unsavedChanges")}</span>
          ) : (
            <span className="text-sm text-gray-500">{t("catalog.products.allSaved")}</span>
          )}
          <div className="flex flex-wrap gap-2">
            <Button type="submit" form="product-form" loading={loading}>
              {t("catalog.products.save")}
            </Button>
            {isEdit ? (
              <>
                <Button type="button" variant="secondary" onClick={() => void onDuplicate()}>
                  {t("catalog.products.duplicate")}
                </Button>
                <Button type="button" variant="secondary" onClick={() => void onDelete()}>
                  {t("catalog.products.delete")}
                </Button>
              </>
            ) : null}
          </div>
        </div>
      </div>
    </Card>
  );
}