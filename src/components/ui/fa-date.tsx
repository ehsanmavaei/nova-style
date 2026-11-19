import {
  formatFaDate,
  formatFaDateTime,
  formatFaRelative,
  toIsoDateTimeAttr,
} from "@/lib/date/format-fa";

type Props = {
  value: unknown;
  withTime?: boolean;
  relative?: boolean;
  className?: string;
};

export function FaDate({ value, withTime, relative, className = "" }: Props) {
  const iso = toIsoDateTimeAttr(value);
  const text = relative
    ? formatFaRelative(value)
    : withTime
      ? formatFaDateTime(value)
      : formatFaDate(value);

  if (!iso) {
    return <span className={className}>—</span>;
  }

  return (
    <time dateTime={iso} className={className} lang="fa">
      {text}
    </time>
  );
}