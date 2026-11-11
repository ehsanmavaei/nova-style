import JSZip from "jszip";
import path from "node:path";

export const MAX_CSV_ZIP_BYTES = 50 * 1024 * 1024;

const IMAGE_EXT = new Set([".jpg", ".jpeg", ".png", ".webp", ".gif", ".bmp"]);

export type ZipLoadResult =
  | { ok: true; zip: JSZip; fileNames: Set<string> }
  | { ok: false; code: string };

function isImageFileName(name: string): boolean {
  const ext = path.posix.extname(name).toLowerCase();
  return IMAGE_EXT.has(ext);
}

function safeZipEntryName(name: string): string | null {
  const norm = name.replace(/\\/g, "/").replace(/^\.\//, "");
  if (!norm || norm.includes("..") || norm.startsWith("/")) {
    return null;
  }
  if (norm.includes("/")) {
    return null;
  }
  if (norm.includes(":")) {
    return null;
  }
  return norm;
}

export function readZipImageEntry(zip: JSZip, fileName: string): JSZip.JSZipObject | null {
  const safe = safeZipEntryName(fileName);
  if (!safe) {
    return null;
  }
  return zip.file(safe) ?? null;
}

export async function loadProductImportZip(buffer: Buffer): Promise<ZipLoadResult> {
  if (buffer.length > MAX_CSV_ZIP_BYTES) {
    return { ok: false, code: "zip_too_large" };
  }
  if (buffer.length < 4 || buffer[0] !== 0x50 || buffer[1] !== 0x4b) {
    return { ok: false, code: "zip_corrupt" };
  }
  let zip: JSZip;
  try {
    zip = await JSZip.loadAsync(buffer);
  } catch {
    return { ok: false, code: "zip_corrupt" };
  }

  for (const rawName of Object.keys(zip.files)) {
    const norm = rawName.replace(/\\/g, "/");
    if (norm.includes("..") || norm.includes("/")) {
      return { ok: false, code: "zip_invalid_entry" };
    }
  }

  const fileNames = new Set<string>();
  for (const rawName of Object.keys(zip.files)) {
    const entry = zip.files[rawName];
    if (!entry || entry.dir) {
      continue;
    }
    const safe = safeZipEntryName(rawName);
    if (!safe) {
      return { ok: false, code: "zip_invalid_entry" };
    }
    if (!isImageFileName(safe)) {
      return { ok: false, code: "zip_non_image" };
    }
    fileNames.add(safe);
  }

  return { ok: true, zip, fileNames };
}
