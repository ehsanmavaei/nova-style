"use client";

import { PageHeader } from "@/components/ui/page-header";
import { t, type MessageKey } from "@/lib/i18n";

type Props = {
  titleKey: MessageKey;
  descriptionKey?: MessageKey;
};

/** Admin page title via client i18n (server RSC segments may not inherit request ALS). */
export function AdminPageHeader({ titleKey, descriptionKey }: Props) {
  return (
    <PageHeader
      title={t(titleKey)}
      description={descriptionKey ? t(descriptionKey) : undefined}
    />
  );
}