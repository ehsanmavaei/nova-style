"use client";

import { IconButton } from "./icon-button";
import { Input } from "./input";

type Props = {
  value: number;
  min?: number;
  max?: number;
  onChange: (n: number) => void;
  minusLabel: string;
  plusLabel: string;
};

export function QuantityInput({ value, min = 1, max = 999, onChange, minusLabel, plusLabel }: Props) {
  return (
    <div className="inline-flex items-center gap-2" dir="ltr">
      <IconButton aria-label={minusLabel} onClick={() => onChange(Math.max(min, value - 1))}>
        −
      </IconButton>
      <Input
        className="w-16 text-center"
        inputMode="numeric"
        value={String(value)}
        onChange={(e) => {
          const n = Number(e.target.value.replace(/\D/g, ""));
          if (Number.isFinite(n)) onChange(Math.min(max, Math.max(min, n)));
        }}
        aria-label="quantity"
      />
      <IconButton aria-label={plusLabel} onClick={() => onChange(Math.min(max, value + 1))}>
        +
      </IconButton>
    </div>
  );
}
