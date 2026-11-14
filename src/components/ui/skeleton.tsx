export function Skeleton({ className = "" }: { className?: string }) {
  return (
    <div
      className={`skeleton-shimmer animate-pulse rounded-2xl bg-[var(--surface-muted)] ${className}`}
      aria-hidden
    />
  );
}
