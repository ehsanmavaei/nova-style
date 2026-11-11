import { validateOutboundUrl } from "@/lib/security/outbound-url";

export const REMOTE_IMAGE_MAX_BYTES = 8 * 1024 * 1024;
export const REMOTE_IMAGE_TIMEOUT_MS = 12_000;

export function validateRemoteImageUrl(raw: string): { ok: true; url: URL } | { ok: false; code: string } {
  const checked = validateOutboundUrl(raw);
  if (!checked.ok) {
    if (checked.code === "invalid_url") return { ok: false, code: "invalid_image_url" };
    if (checked.code === "invalid_url_scheme") return { ok: false, code: "invalid_image_url_scheme" };
    return { ok: false, code: "blocked_image_url_host" };
  }
  return checked;
}

export async function fetchRemoteImageBuffer(url: string): Promise<Buffer> {
  const checked = validateRemoteImageUrl(url);
  if (!checked.ok) {
    throw new Error(checked.code);
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REMOTE_IMAGE_TIMEOUT_MS);
  try {
    const res = await fetch(checked.url, { signal: controller.signal, redirect: "follow" });
    if (!res.ok) {
      throw new Error("image_fetch_failed");
    }
    const len = res.headers.get("content-length");
    if (len) {
      const n = Number.parseInt(len, 10);
      if (Number.isFinite(n) && n > REMOTE_IMAGE_MAX_BYTES) {
        throw new Error("image_too_large");
      }
    }
    const chunks: Uint8Array[] = [];
    let total = 0;
    const body = res.body;
    if (!body) {
      throw new Error("image_fetch_failed");
    }
    const reader = body.getReader();
    for (;;) {
      const { done, value } = await reader.read();
      if (done) {
        break;
      }
      if (value) {
        total += value.length;
        if (total > REMOTE_IMAGE_MAX_BYTES) {
          throw new Error("image_too_large");
        }
        chunks.push(value);
      }
    }
    return Buffer.concat(chunks);
  } finally {
    clearTimeout(timer);
  }
}
