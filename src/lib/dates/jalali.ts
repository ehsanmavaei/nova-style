import { formatFaDate, formatFaDateTime, parseDateValue } from "@/lib/date/format-fa";

/** @deprecated Use `formatFaDate` / `formatFaDateTime` from `@/lib/date/format-fa`. */
export function formatJalaliDateTime(
  date: Date,
  options: { withTime?: boolean } = {},
): string {
  if (!parseDateValue(date)) return "—";
  return options.withTime ? formatFaDateTime(date) : formatFaDate(date);
}