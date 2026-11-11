import { formatJalaliDateTime } from "@/lib/dates/jalali";

type Props = {
  date: Date;
  withTime?: boolean;
  className?: string;
};

export function JalaliDate({ date, withTime, className = "" }: Props) {
  return (
    <time dateTime={date.toISOString()} className={className} lang="fa">
      {formatJalaliDateTime(date, { withTime })}
    </time>
  );
}
