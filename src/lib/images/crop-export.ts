import type { Area } from "react-easy-crop";

export const STOREFront_CARD_ASPECT = 1;

export type AspectPresetId = "free" | "1:1" | "4:5" | "3:4" | "16:9" | "original";

export function aspectValue(
  preset: AspectPresetId,
  naturalWidth: number,
  naturalHeight: number,
): number | undefined {
  switch (preset) {
    case "free":
      return undefined;
    case "1:1":
      return 1;
    case "4:5":
      return 4 / 5;
    case "3:4":
      return 3 / 4;
    case "16:9":
      return 16 / 9;
    case "original":
      return naturalWidth / naturalHeight;
    default:
      return 1;
  }
}

const TO_RADIANS = Math.PI / 180;

function createImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.addEventListener("load", () => resolve(image));
    image.addEventListener("error", reject);
    image.crossOrigin = "anonymous";
    image.src = url;
  });
}

function getRadianAngle(degreeValue: number) {
  return degreeValue * TO_RADIANS;
}

function rotateSize(width: number, height: number, rotation: number) {
  const rotRad = getRadianAngle(rotation);
  return {
    width: Math.abs(Math.cos(rotRad) * width) + Math.abs(Math.sin(rotRad) * height),
    height: Math.abs(Math.sin(rotRad) * width) + Math.abs(Math.cos(rotRad) * height),
  };
}

export type ExportOptions = {
  imageSrc: string;
  crop: Area;
  rotation: number;
  flipHorizontal: boolean;
  outputWidth: number;
  outputHeight: number;
  mime: "image/webp" | "image/jpeg" | "image/png";
  quality: number;
};

export async function renderCroppedBlob(options: ExportOptions): Promise<Blob> {
  const image = await createImage(options.imageSrc);
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("canvas");
  }

  const rotRad = getRadianAngle(options.rotation);
  const { width: bBoxWidth, height: bBoxHeight } = rotateSize(image.width, image.height, options.rotation);

  canvas.width = bBoxWidth;
  canvas.height = bBoxHeight;

  ctx.translate(bBoxWidth / 2, bBoxHeight / 2);
  ctx.rotate(rotRad);
  ctx.scale(options.flipHorizontal ? -1 : 1, 1);
  ctx.translate(-image.width / 2, -image.height / 2);
  ctx.drawImage(image, 0, 0);

  const cropped = document.createElement("canvas");
  const croppedCtx = cropped.getContext("2d");
  if (!croppedCtx) {
    throw new Error("canvas");
  }

  cropped.width = options.outputWidth;
  cropped.height = options.outputHeight;
  croppedCtx.drawImage(
    canvas,
    options.crop.x,
    options.crop.y,
    options.crop.width,
    options.crop.height,
    0,
    0,
    options.outputWidth,
    options.outputHeight,
  );

  return new Promise((resolve, reject) => {
    cropped.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error("blob"));
          return;
        }
        resolve(blob);
      },
      options.mime,
      options.quality,
    );
  });
}

export function fitOutputDimensions(
  cropW: number,
  cropH: number,
  maxLongEdge: number,
  lockedWidth: number | null,
  lockedHeight: number | null,
): { width: number; height: number } {
  let w = lockedWidth ?? cropW;
  let h = lockedHeight ?? cropH;
  const aspect = cropW / cropH;

  if (lockedWidth != null && lockedHeight == null) {
    h = Math.round(lockedWidth / aspect);
  } else if (lockedHeight != null && lockedWidth == null) {
    w = Math.round(lockedHeight * aspect);
  } else if (lockedWidth == null && lockedHeight == null) {
    const long = Math.max(cropW, cropH);
    if (long > maxLongEdge) {
      const scale = maxLongEdge / long;
      w = Math.round(cropW * scale);
      h = Math.round(cropH * scale);
    } else {
      w = Math.round(cropW);
      h = Math.round(cropH);
    }
  }

  return { width: Math.max(1, w), height: Math.max(1, h) };
}

export function formatBytesFa(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}