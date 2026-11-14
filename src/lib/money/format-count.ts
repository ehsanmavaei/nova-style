import { toPersianDigits } from "./format-price";

/** Integer counts with Persian digits and fa-IR grouping. */
export function formatCount(n: number): string {
  const formatted = new Intl.NumberFormat("fa-IR").format(n);
  return toPersianDigits(formatted);
}
