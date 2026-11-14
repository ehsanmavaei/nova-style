import { revalidateTag } from "next/cache";
import { revalidateStoreShell } from "@/server/cache/invalidate-store-shell";

export function revalidateCategoryStorefront(): void {
  try {
    revalidateTag("homepage");
    revalidateTag("categories");
    revalidateStoreShell();
  } catch {
    // Outside a Next.js request (e.g. Vitest) tag revalidation is unavailable.
  }
}