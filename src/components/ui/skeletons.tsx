import { Skeleton } from "@/components/ui/skeleton";
import { Card } from "@/components/ui/card";

export function SkeletonTextLines({
  lines = 3,
  className = "",
}: {
  lines?: number;
  className?: string;
}) {
  const widths = ["w-full", "w-11/12", "w-4/5", "w-3/5"];
  return (
    <div className={`space-y-2 ${className}`}>
      {Array.from({ length: lines }, (_, i) => (
        <Skeleton key={i} className={`h-3.5 ${widths[i % widths.length]}`} />
      ))}
    </div>
  );
}

export function SkeletonImageBox({ className = "aspect-square w-full" }: { className?: string }) {
  return <Skeleton className={`rounded-2xl ${className}`} />;
}

export function SkeletonProductCard() {
  return (
    <div className="flex w-full flex-col">
      <SkeletonImageBox />
      <Skeleton className="mt-2.5 h-4 w-full" />
      <Skeleton className="mt-1.5 h-4 w-2/3" />
    </div>
  );
}

export function SkeletonProductGrid({ count = 8, cols = "grid-cols-2 sm:grid-cols-3 lg:grid-cols-4" }: { count?: number; cols?: string }) {
  return (
    <div className={`grid gap-3 ${cols}`}>
      {Array.from({ length: count }, (_, i) => (
        <SkeletonProductCard key={i} />
      ))}
    </div>
  );
}

export function SkeletonAdminPageTitle() {
  return (
    <div className="space-y-2">
      <Skeleton className="h-8 w-48" />
      <Skeleton className="h-4 w-72 max-w-full" />
    </div>
  );
}

export function SkeletonTableRow({ cells = 5 }: { cells?: number }) {
  return (
    <tr className="border-b border-gray-50">
      {Array.from({ length: cells }, (_, i) => (
        <td key={i} className="px-4 py-3">
          <Skeleton className={`h-4 ${i === 0 ? "w-28" : "w-full max-w-[8rem]"}`} />
        </td>
      ))}
    </tr>
  );
}

export function SkeletonAdminTable({ rows = 8, cells = 5 }: { rows?: number; cells?: number }) {
  return (
    <Card className="overflow-hidden p-0">
      <div className="border-b border-gray-100 px-4 py-3">
        <Skeleton className="h-5 w-40" />
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] text-sm">
          <thead>
            <tr className="border-b border-gray-100 bg-gray-50/80">
              {Array.from({ length: cells }, (_, i) => (
                <th key={i} className="px-4 py-3 text-start">
                  <Skeleton className="h-3.5 w-16" />
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: rows }, (_, i) => (
              <SkeletonTableRow key={i} cells={cells} />
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}