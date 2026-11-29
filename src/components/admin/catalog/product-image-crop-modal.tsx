"use client";
import { useShopI18n } from "@/hooks/use-shop-i18n";

import { useCallback, useEffect, useMemo, useState } from "react";
import Cropper, { type Area, type MediaSize } from "react-easy-crop";
import "react-easy-crop/react-easy-crop.css";
import {
  FlipHorizontal2,
  RotateCcw,
  RotateCw,
  Loader2,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import {
  PRODUCT_IMAGE_MAX_BYTES,
} from "@/lib/catalog/product-images";
import {
  aspectValue,
  fitOutputDimensions,
  formatBytesFa,
  renderCroppedBlob,
  STOREFront_CARD_ASPECT,
  type AspectPresetId,
} from "@/lib/images/crop-export";
import { formatCount } from "@/lib/money/format-count";

export type CropQueueItem =
  | { mode: "upload"; file: File; objectUrl: string }
  | { mode: "replace"; imageId: string; objectUrl: string; fileName: string };

type Props = {
  open: boolean;
  item: CropQueueItem | null;
  queueIndex: number;
  queueTotal: number;
  onClose: () => void;
  onSkip: () => void;
  onApply: (blob: Blob, fileName: string) => Promise<void>;
};

const MAX_LONG_EDGE_OPTIONS = [1200, 1600, 2000, 2400] as const;
const SOURCE_SMALL_PX = 1200;

export function ProductImageCropModal({
  open,
  item,
  queueIndex,
  queueTotal,
  onClose,
  onSkip,
  onApply,
}: Props) {
  const { t } = useShopI18n();

  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [flipH, setFlipH] = useState(false);
  const [aspectPreset, setAspectPreset] = useState<AspectPresetId>("1:1");
  const [mediaSize, setMediaSize] = useState<MediaSize | null>(null);
  const [croppedPixels, setCroppedPixels] = useState<Area | null>(null);
  const [maxLongEdge, setMaxLongEdge] = useState<number>(2400);
  const [outputWidth, setOutputWidth] = useState(1200);
  const [outputHeight, setOutputHeight] = useState(1200);
  const [quality, setQuality] = useState(0.92);
  const [mime, setMime] = useState<"image/webp" | "image/jpeg" | "image/png">("image/webp");
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [estimatedBytes, setEstimatedBytes] = useState<number | null>(null);
  const [applying, setApplying] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const imageSrc = item?.objectUrl ?? "";

  const aspect = useMemo(() => {
    if (!mediaSize) return STOREFront_CARD_ASPECT;
    return aspectValue(aspectPreset, mediaSize.naturalWidth, mediaSize.naturalHeight);
  }, [aspectPreset, mediaSize]);

  const resetEditor = useCallback(() => {
    setCrop({ x: 0, y: 0 });
    setZoom(1);
    setRotation(0);
    setFlipH(false);
    setAspectPreset("1:1");
    setMaxLongEdge(2400);
    setQuality(0.92);
    setMime("image/webp");
    setError(null);
  }, []);

  useEffect(() => {
    if (open && item) {
      resetEditor();
      setMediaSize(null);
      setCroppedPixels(null);
    }
  }, [open, item, resetEditor]);

  useEffect(() => {
    if (!croppedPixels?.width) return;
    const { width, height } = fitOutputDimensions(
      croppedPixels.width,
      croppedPixels.height,
      maxLongEdge,
      null,
      null,
    );
    setOutputWidth(width);
    setOutputHeight(height);
  }, [croppedPixels, maxLongEdge]);

  useEffect(() => {
    if (!open || !item || !croppedPixels?.width) return;
    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        const blob = await renderCroppedBlob({
          imageSrc,
          crop: croppedPixels,
          rotation,
          flipHorizontal: flipH,
          outputWidth,
          outputHeight,
          mime,
          quality,
        });
        if (cancelled) return;
        setEstimatedBytes(blob.size);
        const url = URL.createObjectURL(blob);
        setPreviewUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return url;
        });
      } catch {
        if (!cancelled) setEstimatedBytes(null);
      }
    }, 280);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [
    open,
    item,
    imageSrc,
    croppedPixels,
    rotation,
    flipH,
    outputWidth,
    outputHeight,
    mime,
    quality,
  ]);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  if (!open || !item) return null;

  const fileName =
    item.mode === "upload"
      ? item.file.name.replace(/\.[^.]+$/, "") +
        (mime === "image/png" ? ".png" : mime === "image/webp" ? ".webp" : ".jpg")
      : item.fileName;

  const sourceTooSmall =
    mediaSize != null && Math.max(mediaSize.naturalWidth, mediaSize.naturalHeight) < SOURCE_SMALL_PX;

  const originalSize =
    item.mode === "upload"
      ? item.file.size
      : null;

  async function handleApply() {
    if (!croppedPixels?.width) {
      setError(t("catalog.products.imageCropNotReady"));
      return;
    }
    setApplying(true);
    setError(null);
    try {
      const blob = await renderCroppedBlob({
        imageSrc,
        crop: croppedPixels,
        rotation,
        flipHorizontal: flipH,
        outputWidth,
        outputHeight,
        mime,
        quality,
      });
      if (blob.size > PRODUCT_IMAGE_MAX_BYTES) {
        setError(t("catalog.products.imageExportTooLarge"));
        return;
      }
      await onApply(blob, fileName);
    } catch {
      setError(t("errors.generic"));
    } finally {
      setApplying(false);
    }
  }

  function onWidthChange(w: number) {
    setOutputWidth(w);
    if (croppedPixels?.width && croppedPixels.height) {
      const aspectR = croppedPixels.width / croppedPixels.height;
      setOutputHeight(Math.max(1, Math.round(w / aspectR)));
    }
  }

  function onHeightChange(h: number) {
    setOutputHeight(h);
    if (croppedPixels?.width && croppedPixels.height) {
      const aspectR = croppedPixels.width / croppedPixels.height;
      setOutputWidth(Math.max(1, Math.round(h * aspectR)));
    }
  }

  const aspectButtons: { id: AspectPresetId; label: string }[] = [
    { id: "free", label: t("catalog.products.cropFree") },
    { id: "1:1", label: "1:1" },
    { id: "4:5", label: "4:5" },
    { id: "3:4", label: "3:4" },
    { id: "16:9", label: "16:9" },
    { id: "original", label: t("catalog.products.cropOriginal") },
  ];

  return (
    <div
      className="fixed inset-0 z-[70] flex items-end justify-center bg-black/50 p-0 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="crop-modal-title"
    >
      <div className="flex max-h-[100dvh] w-full max-w-5xl flex-col overflow-hidden rounded-t-2xl bg-white shadow-xl sm:rounded-2xl">
        <header className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 px-4 py-3">
          <h2 id="crop-modal-title" className="text-lg font-semibold text-gray-900">
            {t("catalog.products.imageEditorTitle")}
          </h2>
          {queueTotal > 1 ? (
            <p className="text-sm text-gray-600">
              {t("catalog.products.imageQueueProgress", {
                current: formatCount(queueIndex + 1),
                total: formatCount(queueTotal),
              })}
            </p>
          ) : null}
        </header>

        <div className="grid flex-1 gap-4 overflow-y-auto p-4 lg:grid-cols-[1.2fr_1fr]">
          <div className="space-y-3">
            <div className="relative h-56 rounded-xl bg-gray-900 sm:h-72">
              <Cropper
                image={imageSrc}
                crop={crop}
                zoom={zoom}
                aspect={aspect}
                rotation={rotation}
                onCropChange={setCrop}
                onZoomChange={setZoom}
                onCropComplete={(_, pixels) => setCroppedPixels(pixels)}
                onMediaLoaded={(size) => {
                  setMediaSize(size);
                  if (item.mode === "upload" && item.file.type === "image/png") {
                    setMime("image/png");
                  } else if (item.mode === "upload" && (item.file.type === "image/jpeg" || item.file.type === "image/jpg")) {
                    setMime("image/jpeg");
                  } else {
                    setMime("image/webp");
                  }
                  const long = Math.max(size.naturalWidth, size.naturalHeight);
                  setMaxLongEdge(Math.min(2400, Math.max(long, 1200)));
                }}
              />
            </div>

            <label className="block text-sm text-gray-700">
              {t("catalog.products.cropZoom")}
              <input
                type="range"
                min={1}
                max={3}
                step={0.05}
                value={zoom}
                className="mt-1 w-full"
                onChange={(e) => setZoom(Number(e.target.value))}
              />
            </label>

            <div className="flex flex-wrap gap-2">
              {aspectButtons.map((b) => (
                <Button
                  key={b.id}
                  type="button"
                  variant={aspectPreset === b.id ? "primary" : "secondary"}
                  className="min-h-9 text-xs"
                  onClick={() => setAspectPreset(b.id)}
                >
                  {b.label}
                </Button>
              ))}
            </div>

            <div className="flex flex-wrap gap-2">
              <Button type="button" variant="secondary" className="min-h-9" onClick={() => setRotation((r) => r - 90)}>
                <RotateCcw className="h-4 w-4" aria-hidden />
                {t("catalog.products.rotateLeft")}
              </Button>
              <Button type="button" variant="secondary" className="min-h-9" onClick={() => setRotation((r) => r + 90)}>
                <RotateCw className="h-4 w-4" aria-hidden />
                {t("catalog.products.rotateRight")}
              </Button>
              <Button
                type="button"
                variant={flipH ? "primary" : "secondary"}
                className="min-h-9"
                onClick={() => setFlipH((f) => !f)}
              >
                <FlipHorizontal2 className="h-4 w-4" aria-hidden />
                {t("catalog.products.flipH")}
              </Button>
            </div>
          </div>

          <aside className="space-y-4">
            {mediaSize ? (
              <div className="space-y-1 text-sm text-gray-600">
                <p>
                  {t("catalog.products.imageOriginalMeta", {
                    w: formatCount(mediaSize.naturalWidth),
                    h: formatCount(mediaSize.naturalHeight),
                    size: originalSize != null ? formatBytesFa(originalSize) : "—",
                  })}
                </p>
                {sourceTooSmall ? (
                  <p className="rounded-lg bg-amber-50 px-2 py-1.5 text-amber-900">{t("catalog.products.imageSourceSmall")}</p>
                ) : null}
              </div>
            ) : null}

            <FieldGroup title={t("catalog.products.imagePreviewStore")}>
              <div className="mx-auto w-36">
                <PreviewFrame url={previewUrl} label={t("catalog.products.previewCard")} />
              </div>
            </FieldGroup>

            <FieldGroup title={t("catalog.products.imagePreviewPdp")}>
              <div className="mx-auto w-full max-w-xs">
                <PreviewFrame url={previewUrl} label={t("catalog.products.previewPdp")} />
              </div>
            </FieldGroup>

            <FieldGroup title={t("catalog.products.imageExportTitle")}>
              <label className="block space-y-1 text-sm">
                <span>{t("catalog.products.maxLongEdge")}</span>
                <Select
                  value={String(maxLongEdge)}
                  onChange={(e) => setMaxLongEdge(Number(e.target.value))}
                >
                  {MAX_LONG_EDGE_OPTIONS.map((n) => (
                    <option key={n} value={n}>
                      {formatCount(n)} px
                    </option>
                  ))}
                </Select>
              </label>
              <div className="grid grid-cols-2 gap-2">
                <label className="block space-y-1 text-sm">
                  <span>{t("catalog.products.outputWidth")}</span>
                  <Input
                    type="number"
                    min={1}
                    dir="ltr"
                    value={outputWidth}
                    onChange={(e) => onWidthChange(Number(e.target.value))}
                  />
                </label>
                <label className="block space-y-1 text-sm">
                  <span>{t("catalog.products.outputHeight")}</span>
                  <Input
                    type="number"
                    min={1}
                    dir="ltr"
                    value={outputHeight}
                    onChange={(e) => onHeightChange(Number(e.target.value))}
                  />
                </label>
              </div>
              <label className="block space-y-1 text-sm">
                <span>{t("catalog.products.outputFormat")}</span>
                <Select
                  value={mime}
                  onChange={(e) => setMime(e.target.value as "image/webp" | "image/jpeg" | "image/png")}
                >
                  <option value="image/webp">WebP</option>
                  <option value="image/jpeg">JPEG</option>
                  <option value="image/png">PNG</option>
                </Select>
              </label>
              {mime !== "image/png" ? (
                <label className="block text-sm">
                  {t("catalog.products.outputQuality")} ({Math.round(quality * 100)}%)
                  <input
                    type="range"
                    min={0.85}
                    max={0.98}
                    step={0.01}
                    value={quality}
                    className="mt-1 w-full"
                    onChange={(e) => setQuality(Number(e.target.value))}
                  />
                </label>
              ) : null}
              <p className="text-sm font-medium text-gray-800">
                {t("catalog.products.outputDimensions", {
                  w: formatCount(outputWidth),
                  h: formatCount(outputHeight),
                })}
              </p>
              {estimatedBytes != null ? (
                <p
                  className={`text-sm ${
                    estimatedBytes > PRODUCT_IMAGE_MAX_BYTES ? "font-medium text-red-700" : "text-gray-600"
                  }`}
                >
                  {t("catalog.products.estimatedSize", { size: formatBytesFa(estimatedBytes) })}
                  {estimatedBytes > PRODUCT_IMAGE_MAX_BYTES
                    ? ` — ${t("catalog.products.imageExportTooLarge")}`
                    : null}
                </p>
              ) : null}
            </FieldGroup>

            {error ? <p className="text-sm text-red-600">{error}</p> : null}
          </aside>
        </div>

        <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-gray-100 px-4 py-3">
          <Button type="button" variant="ghost" onClick={onClose} disabled={applying}>
            {t("checkout.addressBook.cancel")}
          </Button>
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="secondary" onClick={resetEditor} disabled={applying}>
              {t("catalog.products.imageReset")}
            </Button>
            <Button type="button" variant="secondary" onClick={onSkip} disabled={applying}>
              {t("catalog.products.imageSkipEdit")}
            </Button>
            <Button type="button" loading={applying} onClick={() => void handleApply()}>
              {t("catalog.products.imageApplyUpload")}
            </Button>
          </div>
        </footer>
      </div>
    </div>
  );
}

function FieldGroup({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="space-y-2 rounded-xl border border-gray-100 bg-gray-50/80 p-3">
      <h3 className="text-sm font-medium text-gray-900">{title}</h3>
      {children}
    </div>
  );
}

function PreviewFrame({ url, label }: { url: string | null; label: string }) {
  const { t } = useShopI18n();
  return (
    <figure className="space-y-1">
      <div className="relative aspect-square overflow-hidden rounded-2xl bg-[var(--surface-muted,#f3f4f6)]">
        {url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={url} alt="" className="h-full w-full object-cover" />
        ) : (
          <div className="flex h-full min-h-[6rem] items-center justify-center text-xs text-gray-400">
            {t("catalog.products.previewLoading")}
          </div>
        )}
      </div>
      <figcaption className="text-center text-xs text-gray-500">{label}</figcaption>
    </figure>
  );
}