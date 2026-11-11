"use client";

import { Button } from "./button";

type Props = {
  page: number;
  totalPages: number;
  onChange: (p: number) => void;
  labels: { prev: string; next: string };
};

export function Pagination({ page, totalPages, onChange, labels }: Props) {
  return (
    <div className="flex flex-wrap items-center justify-center gap-2">
      <Button
        type="button"
        variant="secondary"
        disabled={page <= 1}
        onClick={() => onChange(page - 1)}
      >
        {labels.prev}
      </Button>
      <span className="min-h-[44px] min-w-[44px] px-2 py-2 text-sm text-gray-700">
        {page} / {totalPages}
      </span>
      <Button
        type="button"
        variant="secondary"
        disabled={page >= totalPages}
        onClick={() => onChange(page + 1)}
      >
        {labels.next}
      </Button>
    </div>
  );
}
