import { t } from "@/lib/i18n";
import { Link } from "@/i18n/navigation";
import { NovaSectionHeading, NovaTitleIcon, NovaSectionViewAllMobile } from "@/components/storefront/nova/section-heading";
import { StorefrontImage } from "@/components/storefront/storefront-image";
import { CategoryFallbackIcon } from "@/components/storefront/nova/category-fallback-icon";
import { categoryImageLgUrl } from "@/lib/catalog/category-image-url";
import type { HomeCategoryCardItem } from "@/server/storefront/home-category-cards";

function desktopGridClass(count: number): string {
  if (count === 1) return "md:grid-cols-1";
  if (count === 3) return "md:grid-cols-3";
  return "md:grid-cols-2";
}

export function NovaGenderCategoryCards({ cards }: { cards: HomeCategoryCardItem[] }) {
  if (!cards.length) {
    return null;
  }

  const gridClass = desktopGridClass(cards.length);
  const threeOnMobile = cards.length === 3;

  return (
    <section className="space-y-5">
      <NovaSectionHeading title={t("store.sections.genderCategories")} icon={<NovaTitleIcon />} viewAllHref="/search" />
      <div className={`grid grid-cols-2 gap-3 ${gridClass} md:gap-4`}>
        {cards.map((c, index) => {
          const imageUrl = categoryImageLgUrl(c.imageKey);
          const mobileSpanClass =
            threeOnMobile && index === 0 ? "col-span-2 md:col-span-1" : "";
          return (
            <Link
              key={c.slug}
              href={c.href}
              className={`group flex flex-col gap-2.5 rounded-3xl bg-[var(--surface-muted)] p-2.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)] ${mobileSpanClass}`}
            >
              <div className="relative aspect-[4/5] w-full overflow-hidden rounded-xl bg-[var(--color-primary)]/8">
                {imageUrl ? (
                  <StorefrontImage
                    src={imageUrl}
                    alt={c.name}
                    fill
                    priority={index === 0}
                    className="object-cover object-center transition-transform duration-300 ease-out motion-reduce:transition-none group-hover:scale-[1.03] group-focus-visible:scale-[1.03]"
                    sizes={
                      threeOnMobile && index === 0
                        ? "(max-width: 768px) 92vw, 300px"
                        : "(max-width: 768px) 44vw, 300px"
                    }
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center">
                    <CategoryFallbackIcon slug={c.slug} iconName={c.iconName} />
                  </div>
                )}
              </div>
              <div className="flex items-center justify-between gap-2 px-0.5">
                <h3 className="min-w-0 flex-1 text-base font-medium leading-snug text-gray-900">{c.name}</h3>
                <span
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--color-primary)] text-sm text-white"
                  aria-hidden
                >
                  ‹
                </span>
              </div>
            </Link>
          );
        })}
      </div>
      <NovaSectionViewAllMobile href="/search" />
    </section>
  );
}