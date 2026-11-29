"use client";

import { PageHeader } from "@/components/ui/page-header";
import { useShopI18n } from "@/hooks/use-shop-i18n";
import type { MessageKey } from "@/lib/i18n";

type Props = {
  titleKey: MessageKey;
  descriptionKey?: MessageKey;
  /** Optional server-rendered description when keys are not enough (e.g. counts). */
  description?: string;
};

/** Admin page title via client i18n (server RSC segments may not inherit request ALS). */
export function AdminPageHeader({ titleKey, descriptionKey, description }: Props) {
  const { t } = useShopI18n();
  return (
    <PageHeader
      title={t(titleKey)}
      description={description ?? (descriptionKey ? t(descriptionKey) : undefined)}
    />
  );
}