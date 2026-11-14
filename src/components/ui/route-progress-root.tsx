import { Suspense } from "react";
import { RouteProgress } from "@/components/ui/route-progress";

export function RouteProgressRoot() {
  return (
    <Suspense fallback={null}>
      <RouteProgress />
    </Suspense>
  );
}