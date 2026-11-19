const STOCK_LOG_REASON_FA: Record<string, string> = {
  MANUAL: "دستی",
  RESTOCK: "ورود کالا",
  SALE: "فروش",
  RELEASE: "آزادسازی",
  REFUND: "استرداد",
  RETURN: "مرجوعی",
  CANCEL: "لغو",
  DAMAGE: "ضایعات",
  RESERVE: "رزرو",
};

export function stockLogReasonLabel(reason: string): string {
  return STOCK_LOG_REASON_FA[reason] ?? reason;
}