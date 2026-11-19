import { FaDate } from "@/components/ui/fa-date";

type Props = {
  date: Date | string;
  withTime?: boolean;
  className?: string;
};

/** @deprecated Prefer `<FaDate value={...} />`. */
export function JalaliDate({ date, withTime, className = "" }: Props) {
  return <FaDate value={date} withTime={withTime} className={className} />;
}