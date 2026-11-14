import { normalizePersianText } from "@/lib/persian/normalize-text";
import { productPublicPath } from "@/lib/catalog/slug";

/** Persian → Latin (approximate) for storefront URL slugs. */
const FA_TO_LATIN: Record<string, string> = {
  ا: "a",
  آ: "a",
  ب: "b",
  پ: "p",
  ت: "t",
  ث: "s",
  ج: "j",
  چ: "ch",
  ح: "h",
  خ: "kh",
  د: "d",
  ذ: "z",
  ر: "r",
  ز: "z",
  ژ: "zh",
  س: "s",
  ش: "sh",
  ص: "s",
  ض: "z",
  ط: "t",
  ظ: "z",
  ع: "a",
  غ: "gh",
  ف: "f",
  ق: "gh",
  ک: "k",
  گ: "g",
  ل: "l",
  م: "m",
  ن: "n",
  و: "o",
  ه: "h",
  ی: "y",
  ئ: "y",
  ؤ: "o",
  ء: "",
  "۰": "0",
  "۱": "1",
  "۲": "2",
  "۳": "3",
  "۴": "4",
  "۵": "5",
  "۶": "6",
  "۷": "7",
  "۸": "8",
  "۹": "9",
};

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function slugFromProductName(name: string): string {
  const normalized = normalizePersianText(name);
  let out = "";
  for (const ch of normalized) {
    if (/[a-z0-9]/.test(ch)) {
      out += ch;
    } else if (ch === " " || ch === "-" || ch === "_") {
      out += "-";
    } else if (FA_TO_LATIN[ch]) {
      out += FA_TO_LATIN[ch];
    }
  }
  out = out
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 200);
  return out || "item";
}

export function isValidProductSlug(slug: string): boolean {
  return SLUG_PATTERN.test(slug.trim());
}

export function productSlugPreviewPath(slug: string): string {
  const s = slug.trim() || "…";
  return productPublicPath(s);
}