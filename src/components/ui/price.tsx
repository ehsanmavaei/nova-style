import { formatToman } from "@/lib/money/format-price";

type Props = {
  amount: number;
  suffix?: string;
  className?: string;
};

export function Price({ amount, suffix, className = "" }: Props) {
  return (
    <span className={`tabular-nums ${className}`} lang="fa">
      {formatToman(amount)}
      {suffix ? ` ${suffix}` : ""}
    </span>
  );
}
