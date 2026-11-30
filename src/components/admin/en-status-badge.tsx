"use client";

import type { EnCompletenessStatus } from "@/lib/admin/localized-content";
import { useShopI18n } from "@/hooks/use-shop-i18n";
import { Badge } from "@/components/ui/badge";

const VARIANT: Record<EnCompletenessStatus, "success" | "warning" | "neutral"> = {
  complete: "success",
  partial: "warning",
  missing: "neutral",
};

export function EnStatusBadge({ status }: { status: EnCompletenessStatus }) {
  const { t } = useShopI18n();
  return (
    <Badge variant={VARIANT[status]}>
      {t(`admin.localized.enStatus.${status}`)}
    </Badge>
  );
}