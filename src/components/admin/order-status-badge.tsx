import type { OrderStatus } from "@prisma/client";
import { Badge } from "@/components/ui/badge";
import { orderStatusLabel } from "@/lib/admin/status-labels";

function variantForStatus(status: OrderStatus): "neutral" | "primary" | "success" | "danger" | "warning" {
  switch (status) {
    case "PENDING_PAYMENT":
      return "warning";
    case "PAID":
    case "DELIVERED":
      return "success";
    case "CANCELLED":
    case "REFUNDED":
    case "RETURNED":
      return "danger";
    case "PROCESSING":
    case "SHIPPED":
      return "primary";
    default:
      return "neutral";
  }
}

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  const label = orderStatusLabel(status);
  return <Badge variant={variantForStatus(status)}>{label}</Badge>;
}
