import { getActiveLocale, t } from "@/lib/i18n";
import { formatMoney } from "@/lib/i18n/format";

type Props = {
  amount: number;
  suffix?: string;
  className?: string;
  showCurrency?: boolean;
};

export function Price({ amount, suffix, className = "", showCurrency = true }: Props) {
  const locale = getActiveLocale();
  const suffixText =
    suffix ?? (showCurrency && locale === "fa" ? t("home.toman") : undefined);
  const display = formatMoney(amount, locale, suffixText ? { suffix: suffixText } : undefined);

  return (
    <span className={`tabular-nums ${className}`} lang={locale} dir="ltr">
      {display}
    </span>
  );
}