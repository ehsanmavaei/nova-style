import Image from "next/image";
import Link from "next/link";
import { NovaSectionHeading, NovaTitleIcon, NovaSectionViewAllMobile } from "@/components/storefront/nova/section-heading";
import { mediaUrlFromKey } from "@/lib/media";

type Card = {
  name: string;
  slug: string;
  href: string;
  imageKey?: string | null;
};

export function NovaGenderCategoryCards({ cards }: { cards: Card[] }) {
  const display = cards.length
    ? cards
    : [
        { name: "لباس زنانه", slug: "lebas-zanane", href: "/c/lebas-zanane", imageKey: null },
        { name: "لباس مردانه", slug: "lebas-mardane", href: "/c/lebas-mardane", imageKey: null },
        { name: "لباس بچگانه", slug: "lebas-bachegane", href: "/c/lebas-bachegane", imageKey: null },
      ];

  return (
    <section className="space-y-5">
      <NovaSectionHeading title="دسته‌بندی محصولات" icon={<NovaTitleIcon />} viewAllHref="/search" />
      <div className="grid gap-4 md:grid-cols-3">
        {display.slice(0, 3).map((c, index) => (
          <div
            key={c.slug}
            className="relative flex min-h-[220px] flex-col justify-between overflow-hidden rounded-2xl bg-white p-5 md:min-h-[300px] md:p-6"
          >
            <CategoryHalo />
            {c.imageKey ? (
              <div className="pointer-events-none absolute bottom-2 start-2 z-[1] h-44 w-36 md:bottom-3 md:start-4 md:h-52 md:w-40">
                <Image
                  src={mediaUrlFromKey(c.imageKey)}
                  alt={c.name}
                  fill
                  priority={index === 0}
                  className="object-contain object-bottom mix-blend-multiply"
                  sizes="160px"
                />
              </div>
            ) : null}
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
