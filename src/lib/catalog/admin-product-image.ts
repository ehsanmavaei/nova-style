import { mediaUrlFromKey } from "@/lib/media";

export type AdminProductImageJson = {
  id: string;
  alt: string;
  sortOrder: number;
  isMain: boolean;
  keyThumb: string;
  keyMd: string;
  keyLg: string;
  urls: { thumb: string; md: string; lg: string };
  version: string;
};

export type ProductImageRow = {
  id: string;
  keyThumb: string;
  keyMd: string;
  keyLg: string;
  alt: string;
  enAlt?: string;
  sortOrder: number;
  version?: string;
  thumbUrl?: string;
};

export type ImagesMutationResponse = {
  ok?: boolean;
  error?: string;
  images?: AdminProductImageJson[];
};

export function mapApiImagesToRows(api: AdminProductImageJson[]): ProductImageRow[] {
  return api.map((img) => ({
    id: img.id,
    alt: img.alt,
    sortOrder: img.sortOrder,
    keyThumb: img.keyThumb,
    keyMd: img.keyMd,
    keyLg: img.keyLg,
    version: img.version,
    thumbUrl: img.urls.thumb,
  }));
}

export function thumbDisplayUrl(img: ProductImageRow): string {
  if (img.thumbUrl) return img.thumbUrl;
  const base = mediaUrlFromKey(img.keyThumb || img.keyMd);
  return img.version ? `${base}?v=${encodeURIComponent(img.version)}` : base;
}

export function lgDisplayUrl(img: ProductImageRow): string {
  const base = mediaUrlFromKey(img.keyLg || img.keyMd);
  return img.version ? `${base}?v=${encodeURIComponent(img.version)}` : base;
}

export function imagesPropsSignature(rows: ProductImageRow[]): string {
  return rows.map((i) => `${i.id}:${i.keyThumb}:${i.sortOrder}:${i.version ?? ""}`).join("|");
}