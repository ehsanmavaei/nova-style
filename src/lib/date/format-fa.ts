const LOCALE = "fa-IR-u-ca-persian";
const TEHRAN = "Asia/Tehran";

const faDate = new Intl.DateTimeFormat(LOCALE, {
  timeZone: TEHRAN,
  day: "numeric",
  month: "long",
  year: "numeric",
});

const faTime = new Intl.DateTimeFormat(LOCALE, {
  timeZone: TEHRAN,
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

const faMonthYear = new Intl.DateTimeFormat(LOCALE, {
  timeZone: TEHRAN,
  month: "long",
  year: "numeric",
});

const faDayOnly = new Intl.DateTimeFormat(LOCALE, {
  timeZone: TEHRAN,
  day: "numeric",
});

const faRelative = new Intl.RelativeTimeFormat(LOCALE, { numeric: "auto" });

export function parseDateValue(value: unknown): Date | null {
  if (value == null || value === "") return null;
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value;
  }
  if (typeof value === "number") {
    const d = new Date(value);
    return Number.isNaN(d.getTime()) ? null : d;
  }
  if (typeof value === "string") {
    const d = new Date(value);
    return Number.isNaN(d.getTime()) ? null : d;
  }
  return null;
}

export function toIsoDateTimeAttr(value: unknown): string | undefined {
  const d = parseDateValue(value);
  return d ? d.toISOString() : undefined;
}

/** Gregorian YYYY-MM-DD bucket keys (UTC calendar date) → Jalali label in Tehran. */
export function formatFaDateKey(isoDate: string): string {
  return formatFaDate(`${isoDate}T12:00:00.000Z`);
}

/** Gregorian YYYY-MM month bucket → Jalali month + year in Tehran. */
export function formatFaMonthKey(isoMonth: string): string {
  const d = parseDateValue(`${isoMonth}-15T12:00:00.000Z`);
  if (!d) return "—";
  return faMonthYear.format(d);
}

export function formatFaDate(value: unknown): string {
  const d = parseDateValue(value);
  if (!d) return "—";
  return faDate.format(d);
}

export function formatFaDateTime(value: unknown): string {
  const d = parseDateValue(value);
  if (!d) return "—";
  return `${faDate.format(d)}، ${faTime.format(d)}`;
}

export function formatFaRelative(value: unknown, now: Date = new Date()): string {
  const d = parseDateValue(value);
  if (!d) return "—";
  const diffMs = d.getTime() - now.getTime();
  const absSec = Math.abs(diffMs) / 1000;
  const sign = diffMs < 0 ? -1 : 1;

  const units: { unit: Intl.RelativeTimeFormatUnit; seconds: number }[] = [
    { unit: "year", seconds: 365.25 * 86_400 },
    { unit: "month", seconds: 30.44 * 86_400 },
    { unit: "week", seconds: 7 * 86_400 },
    { unit: "day", seconds: 86_400 },
    { unit: "hour", seconds: 3_600 },
    { unit: "minute", seconds: 60 },
    { unit: "second", seconds: 1 },
  ];

  for (const { unit, seconds } of units) {
    if (absSec >= seconds || unit === "second") {
      const amount = Math.round((absSec / seconds) * sign);
      return faRelative.format(amount, unit);
    }
  }
  return "—";
}

export function formatFaChartDayLabel(isoDate: string): string {
  const d = parseDateValue(`${isoDate}T12:00:00.000Z`);
  if (!d) return "—";
  return faDayOnly.format(d);
}