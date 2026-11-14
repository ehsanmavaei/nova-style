import { toPersianDigits } from "./format-price";

const PERSIAN_DIGITS = "۰۱۲۳۴۵۶۷۸۹";

export function parsePersianInteger(input: string): number {
  const latin = input.replace(/[۰-۹]/g, (d) => {
    const i = PERSIAN_DIGITS.indexOf(d);
    return i >= 0 ? String(i) : "";
  });
  const digits = latin.replace(/[^\d]/g, "");
  if (!digits) return 0;
  return Number(digits);
}

export function formatPersianInteger(n: number): string {
  if (!Number.isFinite(n)) return "";
  const formatted = new Intl.NumberFormat("fa-IR").format(Math.max(0, Math.floor(n)));
  return toPersianDigits(formatted);
}