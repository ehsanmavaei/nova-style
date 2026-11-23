import { t } from "@/lib/i18n";

const QUOTE_COUPON_CODES: Record<string, string> = {
  out_of_stock: "checkout.errors.outOfStock",
  price_changed: "checkout.errors.priceChanged",
  cart_empty: "checkout.errors.cartEmpty",
  address_not_found: "checkout.errors.addressNotFound",
  shipping_unavailable: "checkout.errors.shippingUnavailable",
  product_unavailable: "checkout.errors.productUnavailable",
  not_found: "coupon.errors.notFound",
  expired: "coupon.errors.expired",
  min_order: "coupon.errors.minOrder",
  limit_total: "coupon.errors.limitTotal",
  limit_customer: "coupon.errors.limitCustomer",
  not_applicable: "coupon.errors.notApplicable",
  invalid_code: "coupon.errors.invalid",
  checkout_failed: "checkout.errors.failed",
  idempotency_conflict: "checkout.errors.idempotencyConflict",
};

/** Map stable service error codes to localized `t()` messages (active request locale). */
export function storefrontErrorMessage(code: string): string {
  const key = QUOTE_COUPON_CODES[code];
  if (key) {
    return t(key as Parameters<typeof t>[0]);
  }
  return t("errors.generic");
}

export function couponErrorMessage(code: string): string {
  const key = QUOTE_COUPON_CODES[code] ?? "coupon.errors.invalid";
  return t(key as Parameters<typeof t>[0]);
}