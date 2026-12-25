"use client";

import { useShopI18n } from "@/hooks/use-shop-i18n";
import { Link } from "@/i18n/navigation";
import { StorefrontImage } from "@/components/storefront/storefront-image";
import { effectiveUnitPriceToman, isSalePriceActive } from "@/lib/catalog/sale-price";
import { mediaUrlFromKey } from "@/lib/media";

export type NovaCarouselProduct = {
  id: string;
  name: string;
  slug: string;
  images: Array<{ keyThumb: string; keyMd?: string; alt?: string }>;
  variants: Array<{
    price: number;
    salePrice: number | null;
    saleStartsAt: Date | null;
    saleEndsAt: Date | null;
    onHand: number;
    reserved: number;
  }>;
};

type Props = {
  product: NovaCarouselProduct;
  showDiscountBadge?: boolean;
  className?: string;
};

export function NovaProductCard({ product, showDiscountBadge, className = "" }: Props) {
  const { locale, money, quantity, t } = useShopI18n();
  const variant = product.variants[0];
  const image = product.images[0];
  const now = new Date();
  const unit = variant ? effectiveUnitPriceToman(variant, now) : 0;
  const onSale = variant ? isSalePriceActive(variant, now) : false;
  const was = variant && onSale ? variant.price : null;
  const pct =
    variant && onSale && variant.price > 0
      ? Math.round(((variant.price - unit) / variant.price) * 100)
      : null;

  return (
    <Link
      href={`/p/${product.slug}`}
      className={`group flex w-full flex-col ${className}`}
    >
      <div className="relative aspect-square overflow-hidden rounded-2xl bg-[var(--surface-muted)]">
        {showDiscountBadge && pct != null && pct > 0 ? (
          <span className="absolute end-2 top-2 z-10 rounded-md bg-[var(--color-discount)] px-2 py-0.5 text-xs font-medium text-white">
            {t("store.product.discountPercent", { pct: quantity(pct) })}
          </span>
        ) : null}
        {image ? (
          <StorefrontImage
            src={mediaUrlFromKey(image.keyMd ?? image.keyThumb)}
            alt={image.alt || product.name}
            fill
            sizes="(max-width: 640px) 45vw, (max-width: 1280px) 220px, 240px"
            className="object-cover transition group-hover:scale-[1.02]"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-sm text-gray-400">{product.name.slice(0, 2)}</div>
        )}
      </div>
      <h3 className="mt-2.5 line-clamp-2 text-[0.84rem] leading-6 text-gray-800 group-hover:text-[var(--color-primary)]">
        {product.name}
      </h3>
      <div className="mt-1 flex flex-wrap items-baseline gap-2 text-sm">
        <span className="font-semibold text-gray-900">
          {locale === "fa" ? money(unit, { suffix: t("home.toman") }) : money(unit)}
        </span>
        {was != null && showDiscountBadge ? (
          <span className="text-xs text-gray-400 line-through">{money(was)}</span>
        ) : null}
      </div>
    </Link>
  );
}
