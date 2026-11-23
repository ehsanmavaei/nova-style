import type { ShopLocale } from "@/i18n/config";
import { formatFaDate, formatFaDateTime, formatFaRelative } from "@/lib/date/format-fa";
import { formatCount } from "@/lib/money/format-count";
import { formatToman, toPersianDigits } from "@/lib/money/format-price";

type FormatDateOpts = {
  withTime?: boolean;
  relative?: boolean;
};

const EN_TOMA_SUFFIX = " Toman";

/** Money in toman; FA uses Persian digits, EN uses Latin digits. */
export function formatMoney(amount: number, locale: ShopLocale, opts?: { suffix?: string }): string {
  if (locale === "fa") {
    const core = formatToman(amount);
    const suffix = opts?.suffix ?? "";
    return suffix ? `${core} ${suffix}` : core;
  }
  const abs = Math.abs(amount);
  const formatted = new Intl.NumberFormat("en-US").format(abs);
  if (opts?.suffix) {
    return `${formatted} ${opts.suffix}`;
  }
  return `${formatted}${EN_TOMA_SUFFIX}`;
}

export function formatQuantity(n: number, locale: ShopLocale): string {
  if (locale === "fa") {
    return formatCount(n);
  }
  return new Intl.NumberFormat("en-US").format(n);
}

export function formatDate(value: unknown, locale: ShopLocale, opts?: FormatDateOpts): string {
  if (locale === "fa") {
    if (opts?.relative) {
      return formatFaRelative(value);
    }
    if (opts?.withTime) {
      return formatFaDateTime(value);
    }
    return formatFaDate(value);
  }
  const date = value instanceof Date ? value : value ? new Date(String(value)) : null;
  if (!date || Number.isNaN(date.getTime())) {
    return "—";
  }
  if (opts?.relative) {
    const now = Date.now();
    const diffMs = date.getTime() - now;
    const diffDays = Math.round(diffMs / (1000 * 60 * 60 * 24));
    const rtf = new Intl.RelativeTimeFormat("en", { numeric: "auto" });
    if (Math.abs(diffDays) >= 1) {
      return rtf.format(diffDays, "day");
    }
    const diffHours = Math.round(diffMs / (1000 * 60 * 60));
    if (Math.abs(diffHours) >= 1) {
      return rtf.format(diffHours, "hour");
    }
    const diffMinutes = Math.round(diffMs / (1000 * 60));
    return rtf.format(diffMinutes, "minute");
  }
  const intl = new Intl.DateTimeFormat("en-GB", {
    dateStyle: opts?.withTime ? "medium" : "medium",
    timeStyle: opts?.withTime ? "short" : undefined,
  });
  return intl.format(date);
}

/** Short axis label for admin sales charts (Jalali vs Gregorian). */
export function formatReportMonthKey(isoMonth: string, locale: ShopLocale): string {
  const date = new Date(`${isoMonth}-15T12:00:00.000Z`);
  if (Number.isNaN(date.getTime())) {
    return "—";
  }
  if (locale === "fa") {
    return new Intl.DateTimeFormat("fa-IR-u-ca-persian", {
      month: "long",
      year: "numeric",
      timeZone: "Asia/Tehran",
    }).format(date);
  }
  return new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric" }).format(date);
}

export function formatChartDayLabel(day: string, locale: ShopLocale): string {
  const date = new Date(`${day}T12:00:00`);
  if (Number.isNaN(date.getTime())) {
    return day;
  }
  if (locale === "fa") {
    return new Intl.DateTimeFormat("fa-IR", { day: "numeric", month: "short" }).format(date);
  }
  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short" }).format(date);
}

/** Re-export for callers that need digit shaping in FA-only paths. */
export { toPersianDigits };