"use client";

import Link from "next/link";
import { ProductStatus } from "@prisma/client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { t } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { mediaUrlFromKey } from "@/lib/media";

type VariantRow = {
  id?: string;
  sku: string;
  price: number;
  salePrice: number | null;
  onHand: number;
};

type CategoryOption = { id: string; name: string };
type BrandOption = { id: string; name: string };

export type ProductFormInitial = {
  id?: string;
  name: string;
  slug: string;
  primaryCategoryId: string;
  brandId: string | null;
  status: ProductStatus;
  shortDescription: string;
  description: string;
  variants: VariantRow[];
  images?: { id: string; keyMd: string; alt: string }[];
};

type Props = {
  categories: CategoryOption[];
  brands: BrandOption[];
  initial: ProductFormInitial;
};

export function ProductForm({ categories, brands, initial }: Props) {
  const router = useRouter();
  const [form, setForm] = useState(initial);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);

  const isEdit = Boolean(initial.id);

  function setVariant(idx: number, patch: Partial<VariantRow>) {
    setForm((f) => {
      const variants = [...f.variants];
      variants[idx] = { ...variants[idx]!, ...patch };
      return { ...f, variants };
    });
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setMessage(null);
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
          shortDescription: form.shortDescription,
          description: form.description,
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
        setError(j.error ?? t("errors.generic"));
        return;
      }
      setMessage(t("catalog.products.saved"));
      if (!isEdit && j.item?.id) {
        router.push(`/admin/products/${j.item.id}`);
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
    if (!initial.id) {
      return;
    }
    if (!window.confirm(t("catalog.products.delete"))) {
      return;
    }
    const res = await fetch(`/api/admin/products/${initial.id}`, { method: "DELETE" });
    if (res.ok) {
      router.push("/admin/products");
    }
  }

  async function onDuplicate() {
    if (!initial.id) {
      return;
    }
    const res = await fetch(`/api/admin/products/${initial.id}/duplicate`, { method: "POST" });
    const j = (await res.json()) as { item?: { id: string } };
    if (res.ok && j.item?.id) {
      router.push(`/admin/products/${j.item.id}`);
    }
  }

  async function onUpload(file: File) {
    if (!initial.id) {
      return;
    }
    setUploading(true);
    const fd = new FormData();
    fd.set("file", file);
    fd.set("productId", initial.id);
    try {
      await fetch("/api/admin/uploads", { method: "POST", body: fd });
      router.refresh();
    } finally {
      setUploading(false);
    }
  }

  return (
    <Card className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-lg font-semibold text-gray-900">
          {isEdit ? t("catalog.products.edit") : t("catalog.products.new")}
        </h1>
        <Link href="/admin/products" className="text-sm text-[var(--color-primary)]">
          {t("admin.nav.products")}
        </Link>
      </div>
      <form className="space-y-4" onSubmit={onSubmit}>
        <div className="grid gap-3 md:grid-cols-2">
          <label className="block space-y-1">
            <span className="text-sm text-gray-700">{t("catalog.products.name")}</span>
            <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          </label>
          <label className="block space-y-1" dir="ltr">
            <span className="text-sm text-gray-700">{t("catalog.products.slug")}</span>
            <Input value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} />
          </label>
          <label className="block space-y-1">
            <span className="text-sm text-gray-700">{t("catalog.products.category")}</span>
            <select
              className="w-full rounded-md border border-gray-200 px-3 py-2 text-sm"
              value={form.primaryCategoryId}
              onChange={(e) => setForm({ ...form, primaryCategoryId: e.target.value })}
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
              className="w-full rounded-md border border-gray-200 px-3 py-2 text-sm"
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
          <label className="block space-y-1">
            <span className="text-sm text-gray-700">{t("catalog.products.status")}</span>
            <select
              className="w-full rounded-md border border-gray-200 px-3 py-2 text-sm"
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value as ProductStatus })}
            >
              {Object.values(ProductStatus).map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </label>
        </div>
        <label className="block space-y-1">
          <span className="text-sm text-gray-700">{t("catalog.products.shortDescription")}</span>
          <Input
            value={form.shortDescription}
            onChange={(e) => setForm({ ...form, shortDescription: e.target.value })}
          />
        </label>
        <label className="block space-y-1">
          <span className="text-sm text-gray-700">{t("catalog.products.description")}</span>
          <textarea
            className="min-h-24 w-full rounded-md border border-gray-200 px-3 py-2 text-sm"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
          />
        </label>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <h2 className="font-medium text-gray-900">{t("catalog.products.variants")}</h2>
            <Button
              type="button"
              variant="secondary"
              onClick={() =>
                setForm({
                  ...form,
                  variants: [
                    ...form.variants,
                    { sku: "", price: 0, salePrice: null, onHand: 0 },
                  ],
                })
              }
            >
              {t("catalog.products.addVariant")}
            </Button>
          </div>
          {form.variants.map((v, idx) => (
            <div key={v.id ?? idx} className="grid gap-2 rounded border border-gray-100 p-3 md:grid-cols-4">
              <Input
                placeholder={t("catalog.products.sku")}
                value={v.sku}
                onChange={(e) => setVariant(idx, { sku: e.target.value })}
                dir="ltr"
                required
              />
              <Input
                type="number"
                placeholder={t("catalog.products.price")}
                value={v.price}
                onChange={(e) => setVariant(idx, { price: Number(e.target.value) })}
                dir="ltr"
                min={0}
                required
              />
              <Input
                type="number"
                placeholder={t("catalog.products.salePrice")}
                value={v.salePrice ?? ""}
                onChange={(e) =>
                  setVariant(idx, {
                    salePrice: e.target.value === "" ? null : Number(e.target.value),
                  })
                }
                dir="ltr"
                min={0}
              />
              <Input
                type="number"
                placeholder={t("catalog.products.onHand")}
                value={v.onHand}
                onChange={(e) => setVariant(idx, { onHand: Number(e.target.value) })}
                dir="ltr"
                min={0}
              />
            </div>
          ))}
        </div>

        {isEdit && (
          <div className="space-y-2">
            <h2 className="font-medium text-gray-900">{t("catalog.products.images")}</h2>
            <div className="flex flex-wrap gap-2">
              {(form.images ?? []).map((img) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  key={img.id}
                  src={mediaUrlFromKey(img.keyMd)}
                  alt={img.alt}
                  className="h-20 w-20 rounded object-cover"
                />
              ))}
            </div>
            <label className="inline-block">
              <span className="sr-only">{t("catalog.products.uploadImage")}</span>
              <input
                type="file"
                accept="image/*"
                disabled={uploading}
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) {
                    void onUpload(f);
                  }
                }}
              />
            </label>
          </div>
        )}

        {error && <p className="text-sm text-red-600">{error}</p>}
        {message && <p className="text-sm text-green-700">{message}</p>}
        <div className="flex flex-wrap gap-2">
          <Button type="submit" disabled={loading}>
            {t("catalog.products.save")}
          </Button>
          {isEdit && (
            <>
              <Button type="button" variant="secondary" onClick={() => void onDuplicate()}>
                {t("catalog.products.duplicate")}
              </Button>
              <Button type="button" variant="secondary" onClick={() => void onDelete()}>
                {t("catalog.products.delete")}
              </Button>
            </>
          )}
        </div>
      </form>
    </Card>
  );
}
