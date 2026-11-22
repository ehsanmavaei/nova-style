import { formatDate } from "@/lib/i18n/format";
import { getActiveLocale } from "@/lib/i18n";
import { toIsoDateTimeAttr } from "@/lib/date/format-fa";

type Props = {
  value: unknown;
  withTime?: boolean;
  relative?: boolean;
  className?: string;
};

/** Locale-aware date display (Jalali + Persian digits for fa, Gregorian for en). */
export function LocaleDate({ value, withTime, relative, className = "" }: Props) {
  const locale = getActiveLocale();
  const iso = toIsoDateTimeAttr(value);
  const text = formatDate(value, locale, { withTime, relative });

  if (!iso) {
    return <span className={className}>—</span>;
  }

  return (
    <time dateTime={iso} className={className} lang={locale}>
      {text}
    </time>
  );
}

/** @deprecated Use LocaleDate */
export const FaDate = LocaleDate;
