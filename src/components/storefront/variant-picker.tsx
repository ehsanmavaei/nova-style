"use client";

import { useShopI18n } from "@/hooks/use-shop-i18n";
import { Link } from "@/i18n/navigation";
import { variantUnitPrice } from "@/lib/money/variant-price";

type VariantRow = {
  id: string;
  sku: string;
  price: number;
  salePrice: number | null;
  label: string;
};

type Props = {
  productSlug: string;
  variants: VariantRow[];
  selectedSku: string;
  onSelect?: (sku: string) => void;
};

export function VariantPicker({ productSlug, variants, selectedSku, onSelect }: Props) {
  const { money } = useShopI18n();
  return (
    <ul className="flex flex-wrap gap-2">
      {variants.map((v) => {
        const active = v.sku === selectedSku;
        const price = variantUnitPrice(v.price, v.salePrice);
        const className = `interactive block rounded-xl border px-3 py-2 text-sm transition duration-150 ${
          active
            ? "border-[var(--color-primary)] bg-[var(--color-primary)]/10"
            : "border-gray-200 hover:border-gray-300 hover:bg-gray-50 active:bg-gray-100"
        }`;
        return (
          <li key={v.id}>
            {onSelect ? (
              <button type="button" className={className} onClick={() => onSelect(v.sku)}>
                <span className="font-medium">{v.label || v.sku}</span>
                <span className="mt-1 block text-xs text-gray-600">{money(price)}</span>
              </button>
            ) : (
              <Link href={`/p/${productSlug}?v=${encodeURIComponent(v.sku)}`} className={className}>
                <span className="font-medium">{v.label || v.sku}</span>
                <span className="mt-1 block text-xs text-gray-600">{money(price)}</span>
              </Link>
            )}
          </li>
        );
      })}
    </ul>
  );
}
