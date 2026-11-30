"use client";
import { useShopI18n } from "@/hooks/use-shop-i18n";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { GripVertical, ImagePlus, Loader2, Pencil, RefreshCw, Star, X } from "lucide-react";
import {
  ProductImageCropModal,
  type CropQueueItem,
} from "@/components/admin/catalog/product-image-crop-modal";

import { adminErrorText } from "@/lib/permissions/permission-labels";
import {
  PRODUCT_IMAGE_ALLOWED_TYPES,
  PRODUCT_IMAGE_MAX_BYTES,
  PRODUCT_MAX_IMAGES,
} from "@/lib/catalog/product-images";
import {
  type ImagesMutationResponse,
  type ProductImageRow,
  imagesPropsSignature,
  lgDisplayUrl,
  mapApiImagesToRows,
  thumbDisplayUrl,
} from "@/lib/catalog/admin-product-image";
import { formatCount } from "@/lib/money/format-count";
import { useToast } from "@/components/ui/toast";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { LocalizedFields } from "@/components/admin/localized-fields";

export type { ProductImageRow } from "@/lib/catalog/admin-product-image";

type PendingUpload = {
  id: string;
  previewUrl: string;
  name: string;
  status: "uploading" | "error";
  error?: string;
};

type Props = {
  productId: string;
  initialImages: ProductImageRow[];
};

function validateFile(file: File, tr: (key: string) => string): string | null {
  if (!PRODUCT_IMAGE_ALLOWED_TYPES.has(file.type)) {
    return tr("catalog.products.imageInvalidType");
  }
  if (file.size > PRODUCT_IMAGE_MAX_BYTES) {
    return tr("catalog.upload.tooLarge");
  }
  return null;
}

function sortImages(rows: ProductImageRow[]) {
  return [...rows].sort((a, b) => a.sortOrder - b.sortOrder);
}

export function ProductImagesEditor({ productId, initialImages }: Props) {
  const { t } = useShopI18n();

  const router = useRouter();
  const toast = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const replaceInputRef = useRef<HTMLInputElement>(null);
  const replaceTargetRef = useRef<string | null>(null);
  const deleteTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const propsSig = imagesPropsSignature(initialImages);

  const [images, setImages] = useState(() => sortImages(initialImages));
  const [pendingUploads, setPendingUploads] = useState<PendingUpload[]>([]);
  const [dragId, setDragId] = useState<string | null>(null);
  const [dragOverId, setDragOverId] = useState<string | null>(null);
  const [dropzoneActive, setDropzoneActive] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<ProductImageRow | null>(null);
  const [cropQueue, setCropQueue] = useState<CropQueueItem[]>([]);
  const [cropIndex, setCropIndex] = useState(0);
  const cropObjectUrls = useRef<string[]>([]);
  const [altEditor, setAltEditor] = useState<ProductImageRow | null>(null);
  const [altFa, setAltFa] = useState("");
  const [altEn, setAltEn] = useState<Record<string, string>>({});
  const [altSaving, setAltSaving] = useState(false);

  useEffect(() => {
    if (!pendingDelete) {
      setImages(sortImages(initialImages));
    }
  }, [propsSig, initialImages, pendingDelete]);

  function openAltEditor(img: ProductImageRow) {
    setAltEditor(img);
    setAltFa(img.alt);
    setAltEn(img.enAlt ? { alt: img.enAlt } : {});
  }

  async function saveAlt() {
    if (!altEditor) return;
    setAltSaving(true);
    try {
      const payload: { alt: string; en?: { alt?: string } } = { alt: altFa };
      const enAlt = altEn.alt?.trim() ?? "";
      if (enAlt || altEditor.enAlt?.trim()) {
        payload.en = { alt: enAlt };
      }
      const res = await fetch(`/api/admin/products/${productId}/images/${altEditor.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const j = (await res.json()) as ImagesMutationResponse;
      if (res.ok) {
        applyServerImages(j);
        setAltEditor(null);
        toast.show(t("catalog.products.saved"), "success");
      } else {
        toast.show(adminErrorText(j as { code?: string }, t("errors.generic")), "error");
      }
    } finally {
      setAltSaving(false);
    }
  }

  const applyServerImages = useCallback(
    (payload: ImagesMutationResponse) => {
      if (payload.images) {
        setImages(sortImages(mapApiImagesToRows(payload.images)));
      }
      router.refresh();
    },
    [router],
  );

  const atLimit =
    images.length + pendingUploads.length + (cropQueue.length > 0 ? 1 : 0) >= PRODUCT_MAX_IMAGES;

  function trackObjectUrl(url: string) {
    cropObjectUrls.current.push(url);
  }

  function clearCropQueue() {
    for (const url of cropObjectUrls.current) {
      URL.revokeObjectURL(url);
    }
    cropObjectUrls.current = [];
    setCropQueue([]);
    setCropIndex(0);
  }

  function openCropQueue(items: CropQueueItem[]) {
    if (!items.length) return;
    setCropQueue(items);
    setCropIndex(0);
  }

  async function postUploadFile(file: File) {
    const pendingId = crypto.randomUUID();
    const previewUrl = URL.createObjectURL(file);
    setPendingUploads((p) => [...p, { id: pendingId, previewUrl, name: file.name, status: "uploading" }]);
    const fd = new FormData();
    fd.set("file", file);
    fd.set("productId", productId);
    try {
      const res = await fetch("/api/admin/uploads", { method: "POST", body: fd });
      const j = (await res.json()) as ImagesMutationResponse;
      if (!res.ok) {
        toast.show(adminErrorText(j, t("errors.generic")), "error");
        setPendingUploads((p) =>
          p.map((x) =>
            x.id === pendingId ? { ...x, status: "error" as const, error: adminErrorText(j, t("errors.generic")) } : x,
          ),
        );
        return false;
      }
      URL.revokeObjectURL(previewUrl);
      setPendingUploads((p) => p.filter((x) => x.id !== pendingId));
      applyServerImages(j);
      toast.show(t("catalog.products.saved"), "success");
      return true;
    } catch {
      toast.show(t("errors.generic"), "error");
      setPendingUploads((p) =>
        p.map((x) => (x.id === pendingId ? { ...x, status: "error" as const, error: t("errors.generic") } : x)),
      );
      return false;
    }
  }

  async function putReplaceFile(imageId: string, file: File) {
    const pendingId = `replace-${imageId}`;
    const previewUrl = URL.createObjectURL(file);
    setPendingUploads((p) => [...p, { id: pendingId, previewUrl, name: file.name, status: "uploading" }]);
    const fd = new FormData();
    fd.set("file", file);
    try {
      const res = await fetch(`/api/admin/products/${productId}/images/${imageId}`, { method: "PUT", body: fd });
      const j = (await res.json()) as ImagesMutationResponse;
      URL.revokeObjectURL(previewUrl);
      setPendingUploads((p) => p.filter((x) => x.id !== pendingId));
      if (!res.ok) {
        toast.show(adminErrorText(j, t("errors.generic")), "error");
        return false;
      }
      applyServerImages(j);
      toast.show(t("catalog.products.imageReplaced"), "success");
      return true;
    } catch {
      toast.show(t("errors.generic"), "error");
      setPendingUploads((p) => p.filter((x) => x.id !== pendingId));
      return false;
    }
  }

  function enqueueNewFiles(files: FileList | File[]) {
    const list = [...files];
    if (!list.length) return;

    const room = PRODUCT_MAX_IMAGES - images.length - pendingUploads.length;
    if (room <= 0) {
      toast.show(t("catalog.products.imageLimit", { max: formatCount(PRODUCT_MAX_IMAGES) }), "error");
      return;
    }

    const batch = list.slice(0, room);
    if (batch.length < list.length) {
      toast.show(t("catalog.products.imageLimit", { max: formatCount(PRODUCT_MAX_IMAGES) }), "error");
    }

    const queued: CropQueueItem[] = [];
    for (const file of batch) {
      const err = validateFile(file, t);
      if (err) {
        toast.show(err, "error");
        continue;
      }
      const objectUrl = URL.createObjectURL(file);
      trackObjectUrl(objectUrl);
      queued.push({ mode: "upload", file, objectUrl });
    }
    openCropQueue(queued);
  }

  function openEditExisting(img: ProductImageRow) {
    openCropQueue([
      {
        mode: "replace",
        imageId: img.id,
        objectUrl: lgDisplayUrl(img),
        fileName: "edited.webp",
      },
    ]);
  }

  async function handleCropApply(blob: Blob, fileName: string) {
    const item = cropQueue[cropIndex];
    if (!item) return;
    const file = new File([blob], fileName, { type: blob.type || "image/webp" });
    const err = validateFile(file, t);
    if (err) {
      toast.show(err, "error");
      return;
    }
    if (item.mode === "upload") {
      await postUploadFile(file);
    } else {
      await putReplaceFile(item.imageId, file);
    }
    if (cropIndex + 1 >= cropQueue.length) {
      clearCropQueue();
    } else {
      setCropIndex(cropIndex + 1);
    }
  }

  async function handleCropSkip() {
    const item = cropQueue[cropIndex];
    if (!item) {
      clearCropQueue();
      return;
    }
    if (item.mode === "upload") {
      await postUploadFile(item.file);
    }
    if (cropIndex + 1 >= cropQueue.length) {
      clearCropQueue();
    } else {
      setCropIndex(cropIndex + 1);
    }
  }

  function requestRemove(image: ProductImageRow) {
    if (!window.confirm(t("catalog.products.imageConfirmRemove"))) {
      return;
    }
    startPendingDelete(image);
  }

  function startPendingDelete(image: ProductImageRow) {
    if (deleteTimerRef.current) {
      clearTimeout(deleteTimerRef.current);
    }
    setImages((prev) => prev.filter((i) => i.id !== image.id));
    setPendingDelete(image);
    toast.show(t("catalog.products.imageRemovedUndo"), "info");
    deleteTimerRef.current = setTimeout(() => {
      void commitDelete(image);
    }, 5000);
  }

  async function commitDelete(image: ProductImageRow) {
    deleteTimerRef.current = null;
    setPendingDelete(null);
    const res = await fetch(`/api/admin/products/${productId}/images/${image.id}`, { method: "DELETE" });
    const j = (await res.json()) as ImagesMutationResponse;
    if (!res.ok) {
      toast.show(adminErrorText(j, t("errors.generic")), "error");
      setImages((prev) => sortImages([...prev, image]));
      return;
    }
    applyServerImages(j);
  }

  function undoDelete() {
    if (!pendingDelete) return;
    if (deleteTimerRef.current) {
      clearTimeout(deleteTimerRef.current);
      deleteTimerRef.current = null;
    }
    setImages((prev) => sortImages([...prev, pendingDelete]));
    setPendingDelete(null);
    toast.show(t("catalog.products.imageUndoDone"), "success");
  }

  async function setMain(imageId: string) {
    const prev = images;
    setImages((p) => {
      const rest = p.filter((i) => i.id !== imageId);
      const main = p.find((i) => i.id === imageId)!;
      return [main, ...rest].map((img, idx) => ({ ...img, sortOrder: idx }));
    });
    const res = await fetch(`/api/admin/products/${productId}/images`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mainImageId: imageId }),
    });
    const j = (await res.json()) as ImagesMutationResponse;
    if (!res.ok) {
      toast.show(adminErrorText(j, t("errors.generic")), "error");
      setImages(prev);
      return;
    }
    applyServerImages(j);
    toast.show(t("catalog.products.imageMainSet"), "success");
  }

  async function persistOrder(ordered: ProductImageRow[], rollback: ProductImageRow[]) {
    const res = await fetch(`/api/admin/products/${productId}/images`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ order: ordered.map((i) => i.id) }),
    });
    const j = (await res.json()) as ImagesMutationResponse;
    if (!res.ok) {
      toast.show(adminErrorText(j, t("errors.generic")), "error");
      setImages(rollback);
      return;
    }
    applyServerImages(j);
  }

  function onDropReorder(targetId: string) {
    if (!dragId || dragId === targetId) return;
    const rollback = images;
    setImages((prev) => {
      const from = prev.findIndex((i) => i.id === dragId);
      const to = prev.findIndex((i) => i.id === targetId);
      if (from < 0 || to < 0) return prev;
      const next = [...prev];
      const [moved] = next.splice(from, 1);
      next.splice(to, 0, moved!);
      const withOrder = next.map((img, idx) => ({ ...img, sortOrder: idx }));
      void persistOrder(withOrder, rollback);
      return withOrder;
    });
    setDragId(null);
    setDragOverId(null);
  }

  function enqueueReplaceFile(file: File, imageId: string) {
    const err = validateFile(file, t);
    if (err) {
      toast.show(err, "error");
      return;
    }
    const objectUrl = URL.createObjectURL(file);
    trackObjectUrl(objectUrl);
    openCropQueue([{ mode: "replace", imageId, objectUrl, fileName: file.name }]);
  }

  const mainId = images[0]?.id;
  const cropOpen = cropQueue.length > 0;
  const activeCrop = cropQueue[cropIndex] ?? null;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-medium text-gray-900">{t("catalog.products.images")}</h2>
        <span className="text-sm text-gray-600">
          {t("catalog.products.imageCount", {
            current: formatCount(images.length),
            max: formatCount(PRODUCT_MAX_IMAGES),
          })}
        </span>
      </div>

      {pendingDelete ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-sm">
          <span>{t("catalog.products.imagePendingDelete")}</span>
          <Button type="button" variant="secondary" className="min-h-9" onClick={undoDelete}>
            {t("catalog.products.imageUndo")}
          </Button>
        </div>
      ) : null}

      <div
        className={`relative rounded-xl border-2 border-dashed p-6 text-center transition ${
          atLimit
            ? "cursor-not-allowed border-gray-200 bg-gray-50 opacity-60"
            : dropzoneActive
              ? "border-[var(--color-primary)] bg-[var(--color-primary)]/5"
              : "border-gray-200 bg-white hover:border-gray-300"
        }`}
        onDragOver={(e) => {
          if (atLimit) return;
          e.preventDefault();
          setDropzoneActive(true);
        }}
        onDragLeave={() => setDropzoneActive(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDropzoneActive(false);
          if (atLimit) return;
          enqueueNewFiles(e.dataTransfer.files);
        }}
      >
        <input
          ref={fileInputRef}
          type="file"
          className="sr-only"
          accept="image/jpeg,image/png,image/webp"
          multiple
          disabled={atLimit}
          onChange={(e) => {
            if (e.target.files?.length) {
              enqueueNewFiles(e.target.files);
              e.target.value = "";
            }
          }}
        />
        <ImagePlus className="mx-auto h-8 w-8 text-gray-400" aria-hidden />
        <p className="mt-2 text-sm text-gray-700">{t("catalog.products.imageDropHint")}</p>
        <p className="mt-1 text-xs text-gray-500">{t("catalog.products.imageDropTypes")}</p>
        <button
          type="button"
          className="mt-3 text-sm font-medium text-[var(--color-primary)] hover:underline disabled:opacity-50"
          disabled={atLimit}
          onClick={() => fileInputRef.current?.click()}
        >
          {t("catalog.products.uploadImage")}
        </button>
      </div>

      <input
        ref={replaceInputRef}
        type="file"
        className="sr-only"
        accept="image/jpeg,image/png,image/webp"
        onChange={(e) => {
          const f = e.target.files?.[0];
          const id = replaceTargetRef.current;
          if (f && id) enqueueReplaceFile(f, id);
          e.target.value = "";
          replaceTargetRef.current = null;
        }}
      />

      {(images.length > 0 || pendingUploads.length > 0) && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
          {images.map((img) => (
            <div
              key={`${img.id}-${img.version ?? img.keyThumb}`}
              draggable
              onDragStart={() => setDragId(img.id)}
              onDragEnd={() => {
                setDragId(null);
                setDragOverId(null);
              }}
              onDragOver={(e) => {
                e.preventDefault();
                setDragOverId(img.id);
              }}
              onDrop={(e) => {
                e.preventDefault();
                onDropReorder(img.id);
              }}
              className={`group relative overflow-hidden rounded-xl border bg-white shadow-sm ${
                dragOverId === img.id ? "ring-2 ring-[var(--color-primary)]" : "border-gray-200"
              }`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={thumbDisplayUrl(img)}
                alt={img.alt}
                className="aspect-square w-full object-cover"
              />
              {img.id === mainId ? (
                <span className="absolute start-2 top-2">
                  <Badge variant="primary">{t("catalog.products.imageMain")}</Badge>
                </span>
              ) : null}
              <span className="absolute end-2 top-2 cursor-grab rounded-md bg-black/40 p-1 text-white">
                <GripVertical className="h-4 w-4" aria-hidden />
              </span>
              <div className="flex flex-wrap gap-1 border-t border-gray-100 p-2">
                {img.id !== mainId ? (
                  <button
                    type="button"
                    className="interactive flex flex-1 items-center justify-center gap-1 rounded-lg bg-gray-50 px-2 py-1.5 text-xs hover:bg-gray-100 active:bg-gray-200/80"
                    onClick={() => void setMain(img.id)}
                  >
                    <Star className="h-3.5 w-3.5" aria-hidden />
                    {t("catalog.products.setMain")}
                  </button>
                ) : null}
                <button
                  type="button"
                  className="btn-icon bg-gray-50"
                  aria-label={t("catalog.products.imageAlt", { defaultValue: "Alt text" })}
                  onClick={() => openAltEditor(img)}
                >
                  Aa
                </button>
                <button
                  type="button"
                  className="btn-icon bg-gray-50"
                  aria-label={t("catalog.products.editImage")}
                  onClick={() => openEditExisting(img)}
                >
                  <Pencil className="h-4 w-4" aria-hidden />
                </button>
                <button
                  type="button"
                  className="btn-icon bg-gray-50"
                  aria-label={t("catalog.products.replaceImage")}
                  onClick={() => {
                    replaceTargetRef.current = img.id;
                    replaceInputRef.current?.click();
                  }}
                >
                  <RefreshCw className="h-4 w-4" aria-hidden />
                </button>
                <button
                  type="button"
                  className="btn-icon-danger bg-red-50"
                  aria-label={t("catalog.products.removeImage")}
                  onClick={() => requestRemove(img)}
                >
                  <X className="h-4 w-4" aria-hidden />
                </button>
              </div>
            </div>
          ))}

          {pendingUploads.map((p) => (
            <div key={p.id} className="relative overflow-hidden rounded-xl border border-gray-200 bg-gray-50">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p.previewUrl} alt="" className="aspect-square w-full object-cover opacity-90" />
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-1 bg-black/35 px-2 text-center text-white">
                {p.status === "uploading" ? (
                  <>
                    <Loader2 className="h-6 w-6 animate-spin" aria-hidden />
                    <span className="text-xs">{t("catalog.products.imageUploading")}</span>
                  </>
                ) : (
                  <span className="text-xs text-red-100">{p.error}</span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
      <ProductImageCropModal
        open={cropOpen}
        item={activeCrop}
        queueIndex={cropIndex}
        queueTotal={cropQueue.length}
        onClose={clearCropQueue}
        onSkip={() => void handleCropSkip()}
        onApply={handleCropApply}
      />
      <Modal
        open={!!altEditor}
        onClose={() => setAltEditor(null)}
        title={t("catalog.products.imageAlt")}
        closeLabel={t("checkout.addressBook.cancel")}
      >
        <LocalizedFields
          fields={[{ key: "alt", label: t("catalog.products.imageAlt"), faRequired: true }]}
          fa={{ alt: altFa }}
          en={altEn}
          onFaChange={(_, v) => setAltFa(v)}
          onEnChange={(_, v) => setAltEn({ alt: v })}
        />
        <Button type="button" className="mt-3" loading={altSaving} onClick={() => void saveAlt()}>
          {t("checkout.addressBook.save")}
        </Button>
      </Modal>
    </div>
  );
}