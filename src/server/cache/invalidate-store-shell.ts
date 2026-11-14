import { revalidateTag } from "next/cache";

export const STORE_SHELL_CACHE_TAG = "store-shell";

export function revalidateStoreShell(): void {
  try {
    revalidateTag(STORE_SHELL_CACHE_TAG);
  } catch {
    // Outside a Next.js request (e.g. Vitest) tag revalidation is unavailable.
  }
}