import { Link } from "@/i18n/navigation";
import { t } from "@/lib/i18n";
import type { StoreNavCategory } from "@/lib/storefront/nav-types";

type Props = {
  categories: StoreNavCategory[];
  activeSlug?: string;
  sort?: string;
};

function filterHref(categorySlug: string | undefined, sort?: string): string {
  const params = new URLSearchParams();
  if (categorySlug) {
    params.set("category", categorySlug);
  }
  if (sort === "sale") {
    params.set("sort", "sale");
  }
  const qs = params.toString();
  return qs ? `/search?${qs}` : "/search";
}

export function SearchCategoryFilter({ categories, activeSlug, sort }: Props) {
  if (!categories.length) {
    return null;
  }

  const pill = (active: boolean) =>
    active
      ? "border-[var(--color-primary)] bg-[var(--color-primary)]/8 text-[var(--color-primary)]"
      : "border-gray-200 bg-white text-gray-800 hover:border-[var(--color-primary)]";

  return (
    <div className="space-y-2">
      <p className="text-sm font-medium text-gray-900">{t("store.search.filterCategory")}</p>
      <div className="flex flex-wrap gap-2">
        <Link
          href={filterHref(undefined, sort)}
          className={`rounded-xl border px-3 py-1.5 text-sm ${pill(!activeSlug)}`}
        >
          {t("store.search.allCategories")}
        </Link>
        {categories.map((c) => (
          <Link
            key={c.slug}
            href={filterHref(c.slug, sort)}
            className={`rounded-xl border px-3 py-1.5 text-sm ${pill(activeSlug === c.slug)}`}
          >
            {c.name}
          </Link>
        ))}
      </div>
    </div>
  );
}