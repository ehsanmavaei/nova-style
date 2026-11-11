import jalaali from "jalaali-js";
import { toPersianDigits } from "@/lib/money/format-price";

export function formatJalaliDateTime(
  date: Date,
  options: { withTime?: boolean } = {},
): string {
  const { jy, jm, jd } = jalaali.toJalaali(date);
  const pad = (n: number) => String(n).padStart(2, "0");
  const datePart = `${pad(jy)}/${pad(jm)}/${pad(jd)}`;
  if (!options.withTime) {
    return toPersianDigits(datePart);
  }
  const h = pad(date.getHours());
  const m = pad(date.getMinutes());
  return toPersianDigits(`${datePart}، ${h}:${m}`);
}
