"use client";
import { useShopI18n } from "@/hooks/use-shop-i18n";

import Image from "next/image";
import { useRef, useState } from "react";
import { ImagePlus, Loader2, Trash2 } from "lucide-react";
import {
  ProductImageCropModal,
  type CropQueueItem,
} from "@/components/admin/catalog/product-image-crop-modal";

import { adminErrorText, readAdminError } from "@/lib/permissions/permission-labels";
import { Button } from "@/components/ui/button";
import { categoryImageThumbUrl } from "@/lib/catalog/category-image-url";
import { mediaUrlFromKey } from "@/lib/media";
import {
  PRODUCT_IMAGE_ALLOWED_TYPES,
  PRODUCT_IMAGE_MAX_BYTES,
} from "@/lib/catalog/product-images";

type Props = {
  categoryId?: string | null;
  imageKey: string | null;
  onImageKeyChange: (key: string | null) => void;
  layout?: "default" | "modal";
  /** Direct upload for banners (category save not required). */
  uploadTarget?: "category" | "banner";
  onBannerUploaded?: (keys: { imageKey: string; mobileImageKey: string | null } | null) => void;
  fieldLabel?: string;
};

export function CategoryImageField({
  categoryId = null,
  imageKey,
  onImageKeyChange,
  layout = "default",
  uploadTarget = "category",
  onBannerUploaded,
  fieldLabel,
}: Props) {
  const { t } = useShopI18n();

  const inputRef = useRef<HTMLInputElement>(null);
  const [cropItem, setCropItem] = useState<CropQueueItem | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const previewUrl =
    uploadTarget === "banner" && imageKey ? mediaUrlFromKey(imageKey) : categoryImageThumbUrl(imageKey);
  const isModal = layout === "modal";
  const isBanner = uploadTarget === "banner";
  const canUpload = isBanner || Boolean(categoryId);

  function onPickFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (file.size > PRODUCT_IMAGE_MAX_BYTES) {
      setError(t("catalog.upload.tooLarge"));
      return;
    }
    if (!PRODUCT_IMAGE_ALLOWED_TYPES.has(file.type)) {
      setError(t("catalog.products.imageInvalidType"));
      return;
    }
    setError(null);
    const objectUrl = URL.createObjectURL(file);
    setCropItem({ mode: "upload", file, objectUrl });
  }

  async function uploadBlob(blob: Blob, fileName: string) {
    if (!canUpload) {
      setError(t("catalog.categories.saveBeforeImage"));
      return;
    }
    setUploading(true);
    setError(null);
    try {
      const form = new FormData();
      form.set("file", new File([blob], fileName, { type: blob.type }));
      const res = await fetch(
        isBanner ? "/api/admin/banners/upload" : `/api/admin/categories/${categoryId}/image`,
        { method: "POST", body: form },
      );
      if (!res.ok) {
        const j = (await res.json()) as { error?: string };
        setError(adminErrorText(j, t("errors.generic")));
        return;
      }
      if (isBanner) {
        const j = (await res.json()) as { imageKey?: string; mobileImageKey?: string | null };
        if (!j.imageKey) {
          setError(t("errors.generic"));
          return;
        }
        onImageKeyChange(j.imageKey);
        onBannerUploaded?.({ imageKey: j.imageKey, mobileImageKey: j.mobileImageKey ?? null });
      } else {
        const j = (await res.json()) as { imageKey?: string };
        onImageKeyChange(j.imageKey ?? null);
      }
      if (cropItem?.objectUrl) URL.revokeObjectURL(cropItem.objectUrl);
      setCropItem(null);
    } catch {
      setError(t("errors.generic"));
    } finally {
      setUploading(false);
    }
  }

  async function removeImage() {
    if (!imageKey) return;
    if (!window.confirm(t("catalog.categories.removeImageConfirm"))) return;
    if (isBanner) {
      onImageKeyChange(null);
      onBannerUploaded?.(null);
      return;
    }
    if (!categoryId) return;
    setUploading(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/categories/${categoryId}/image`, { method: "DELETE" });
      if (!res.ok) {
        setError(await readAdminError(res, t("errors.generic")));
        return;
      }
      onImageKeyChange(null);
    } finally {
      setUploading(false);
    }
  }

  const previewBox = (
    <div
      className={
        isModal
          ? "relative mx-auto flex h-[220px] w-[220px] items-center justify-center overflow-hidden rounded-2xl border border-gray-200 bg-gray-50"
          : "relative flex h-24 w-24 items-center justify-center overflow-hidden rounded-xl border border-gray-200 bg-gray-50"
      }
    >
      {previewUrl ? (
        <Image
          src={previewUrl}
          alt=""
          width={220}
          height={220}
          className="h-full w-full object-cover"
        />
      ) : (
        <ImagePlus className="h-10 w-10 text-gray-400" aria-hidden />
      )}
      {uploading ? (
        <div className="absolute inset-0 flex items-center justify-center bg-white/80">
          <Loader2 className="h-6 w-6 animate-spin text-gray-600" aria-hidden />
        </div>
      ) : null}
    </div>
  );

  const actions = (
    <div className={`flex flex-col gap-2 ${isModal ? "w-full max-w-[220px]" : ""}`}>
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={onPickFile}
      />
      <Button
        type="button"
        variant="secondary"
        disabled={!canUpload || uploading}
        onClick={() => inputRef.current?.click()}
      >
        {imageKey ? t("catalog.categories.replaceImage") : t("catalog.categories.uploadImage")}
      </Button>
      {imageKey && canUpload ? (
        <Button type="button" variant="secondary" disabled={uploading} onClick={() => void removeImage()}>
          <Trash2 className="h-4 w-4" aria-hidden />
          {t("catalog.categories.removeImage")}
        </Button>
      ) : null}
      {!canUpload ? <p className="text-xs text-gray-500">{t("catalog.categories.saveBeforeImage")}</p> : null}
    </div>
  );

  return (
    <div className="space-y-2">
      <span className="text-sm font-medium text-gray-700">{fieldLabel ?? t("catalog.categories.image")}</span>
      {isModal ? (
        <div className="flex flex-col items-center gap-3">
          {previewBox}
          {actions}
          <p className="max-w-[260px] text-center text-xs leading-relaxed text-gray-500">
            {t("catalog.categories.imageCropHint")}
          </p>
        </div>
      ) : (
        <div className="flex flex-wrap items-start gap-3">
          {previewBox}
          {actions}
        </div>
      )}
      {error ? <p className="text-sm text-red-600">{error}</p> : null}
      <ProductImageCropModal
        open={Boolean(cropItem)}
        item={cropItem}
        queueIndex={0}
        queueTotal={1}
        onClose={() => {
          if (cropItem?.objectUrl) URL.revokeObjectURL(cropItem.objectUrl);
          setCropItem(null);
        }}
        onSkip={() => {
          if (cropItem?.objectUrl) URL.revokeObjectURL(cropItem.objectUrl);
          setCropItem(null);
        }}
        onApply={uploadBlob}
      />
    </div>
  );
}