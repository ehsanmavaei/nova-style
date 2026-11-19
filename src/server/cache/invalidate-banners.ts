import { revalidateTag } from "next/cache";

export function revalidateBannersStorefront() {
  try {
    revalidateTag("banners");
    revalidateTag("homepage");
  } catch {
    /* cache unavailable outside Next request */
  }
}