import Link from "next/link";
import { NovaSectionHeading, NovaTitleIcon, NovaSectionViewAllMobile } from "@/components/storefront/nova/section-heading";
import { StorefrontImage } from "@/components/storefront/storefront-image";
import { CategoryFallbackIcon } from "@/components/storefront/nova/category-fallback-icon";
import { categoryImageLgUrl } from "@/lib/catalog/category-image-url";
import type { HomeCategoryCardItem } from "@/server/storefront/home-category-cards";

const GRID_COLS: Record<number, string> = {
  1: "md:grid-cols-1",
  2: "md:grid-cols-2",
  3: "md:grid-cols-3",
  4: "md:grid-cols-4",
};

export function NovaGenderCategoryCards({ cards }: { cards: HomeCategoryCardItem[] }) {
  if (!cards.length) {
    return null;
  }

  const gridClass = GRID_COLS[Math.min(cards.length, 4)] ?? "md:grid-cols-3";

  return (
    <section className="space-y-5">
      <NovaSectionHeading title="دسته‌بندی محصولات" icon={<NovaTitleIcon />} viewAllHref="/search" />
      <div className={`grid gap-4 ${gridClass}`}>
        {cards.map((c, index) => (
          <div
            key={c.slug}
            className="relative flex min-h-[220px] flex-col justify-between overflow-hidden rounded-2xl bg-white p-5 md:min-h-[300px] md:p-6"
          >
            <CategoryHalo />
            <div className="pointer-events-none absolute bottom-2 start-2 z-[1] relative h-44 w-36 md:bottom-3 md:start-4 md:h-52 md:w-40">
              {c.imageKey ? (
                <StorefrontImage
                  src={categoryImageLgUrl(c.imageKey)!}
                  alt={c.name}
                  fill
                  priority={index === 0}
                  className="object-contain object-bottom mix-blend-multiply"
                  sizes="(max-width: 768px) 144px, 208px"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center">
                  <CategoryFallbackIcon slug={c.slug} iconName={c.iconName} />
                </div>
              )}
            </div>
            <div className="relative z-10 ms-auto max-w-[52%] space-y-3 text-start">
              <h3 className="text-lg font-semibold text-gray-900">{c.name}</h3>
              <Link
                href={c.href}
                className="inline-flex items-center gap-1 rounded-xl border border-gray-200 px-4 py-2 text-sm text-gray-800 hover:border-[var(--color-primary)] hover:text-[var(--color-primary)]"
              >
                مشاهده
                <span aria-hidden className="text-xs">
                  ‹
                </span>
              </Link>
            </div>
          </div>
        ))}
      </div>
      <NovaSectionViewAllMobile href="/search" />
    </section>
  );
}

function CategoryHalo() {
  return (
    <span
      className="pointer-events-none absolute bottom-8 start-1/2 h-36 w-36 -translate-x-1/2 rounded-full bg-[var(--surface-muted)] opacity-90 md:h-44 md:w-44"
      aria-hidden
    />
  );
}