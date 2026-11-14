import type { ProductStatus } from "@prisma/client";
import { Badge } from "@/components/ui/badge";
import { productStatusLabel } from "@/lib/admin/status-labels";

function variantForStatus(status: ProductStatus): "neutral" | "primary" | "success" | "danger" | "warning" {
  switch (status) {
    case "PUBLISHED":
      return "success";
    case "DRAFT":
      return "neutral";
    case "SCHEDULED":
      return "warning";
    case "ARCHIVED":
      return "danger";
    default:
      return "neutral";
  }
}

export function ProductStatusBadge({ status }: { status: ProductStatus }) {
  const label = productStatusLabel(status);
  return <Badge variant={variantForStatus(status)}>{label}</Badge>;
}
