import { StockLogReason } from "@prisma/client";
import { t } from "@/lib/i18n";

const REASONS = [
  StockLogReason.MANUAL,
  StockLogReason.RESTOCK,
  StockLogReason.SALE,
  StockLogReason.RELEASE,
  StockLogReason.REFUND,
  StockLogReason.RETURN,
  StockLogReason.CANCEL,
  StockLogReason.DAMAGE,
  StockLogReason.RESERVE,
] as const;

export function stockLogReasonLabel(reason: string): string {
  const key = `admin.stockLog.reason.${reason}` as Parameters<typeof t>[0];
  const label = t(key);
  return label === key ? reason : label;
}

export function stockLogReasonKeysMissing(): string[] {
  return REASONS.filter((reason) => {
    const key = `admin.stockLog.reason.${reason}` as Parameters<typeof t>[0];
    return t(key) === key;
  });
}