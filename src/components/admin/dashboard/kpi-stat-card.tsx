import type { ReactNode } from "react";
import { Card } from "@/components/ui/card";

type Props = {
  label: string;
  value: ReactNode;
  icon: ReactNode;
  accent?: "default" | "amber" | "primary";
};

const accentRing = {
  default: "ring-gray-100/80",
  amber: "ring-amber-100",
  primary: "ring-[var(--color-primary)]/15",
};

const iconBg = {
  default: "bg-gray-100 text-gray-600",
  amber: "bg-amber-50 text-amber-800",
  primary: "bg-[var(--color-primary)]/10 text-[var(--color-primary)]",
};

export function KpiStatCard({ label, value, icon, accent = "default" }: Props) {
  return (
    <Card className={`flex gap-3 ${accentRing[accent]}`}>
      <div
        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${iconBg[accent]}`}
      >
        {icon}
      </div>
      <div className="min-w-0">
        <p className="text-sm text-gray-600">{label}</p>
        <p className="text-xl font-bold text-gray-900">{value}</p>
      </div>
    </Card>
  );
}
