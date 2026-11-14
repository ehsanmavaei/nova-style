import type { OrderStatus, PaymentStatus, ProductStatus } from "@prisma/client";
import { t } from "@/lib/i18n";

/** Admin-facing labels; API still uses enum strings (DRAFT, PAID, …). */
export const PRODUCT_STATUS_OPTIONS = [
  "DRAFT",
  "SCHEDULED",
  "PUBLISHED",
  "ARCHIVED",
] as const satisfies readonly ProductStatus[];

export const ORDER_STATUS_OPTIONS = [
  "PENDING_PAYMENT",
  "PAID",
  "PROCESSING",
  "SHIPPED",
  "DELIVERED",
  "CANCELLED",
  "REFUNDED",
  "RETURN_REQUESTED",
  "RETURNED",
] as const satisfies readonly OrderStatus[];

export function productStatusLabel(status: ProductStatus): string {
  return t(`admin.status.product.${status}` as "admin.status.product.DRAFT");
}

export function productStatusHint(status: ProductStatus): string {
  return t(`admin.status.productHints.${status}` as "admin.status.productHints.DRAFT");
}

export function orderStatusLabel(status: OrderStatus | string): string {
  const key = `admin.status.order.${status}` as "admin.status.order.PAID";
  const label = t(key);
  return label === key ? String(status) : label;
}

export const PAYMENT_STATUS_OPTIONS = ["PENDING", "VERIFIED", "FAILED"] as const satisfies readonly PaymentStatus[];

export function paymentStatusLabel(status: PaymentStatus | string): string {
  const key = `admin.status.payment.${status}` as "admin.status.payment.PENDING";
  const label = t(key);
  return label === key ? String(status) : label;
}