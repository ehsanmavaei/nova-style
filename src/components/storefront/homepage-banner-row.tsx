import Image from "next/image";
import { Link } from "@/i18n/navigation";
import { mediaUrlFromKey } from "@/lib/media";

export type StoreBanner = {
  id: string;
  title: string;
  subtitle?: string | null;
  ctaLabel?: string | null;
  imageKey: string;
  mobileImageKey: string | null;
  link: string | null;
};

export function HomepageBannerRow({ banners }: { banners: StoreBanner[] }) {
  if (banners.length === 0) return null;
  return (
    <section className="space-y-3">
      <div className="flex gap-3 overflow-x-auto pb-1">
        {banners.map((b, index) => {
          const inner = (
            <div className="relative h-40 w-72 overflow-hidden rounded-lg bg-gray-100">
              <Image
                src={mediaUrlFromKey(b.mobileImageKey ?? b.imageKey)}
                alt={b.title}
                fill
                className="object-cover"
                sizes="(max-width: 375px) 80vw, 288px"
                priority={index === 0}
                fetchPriority={index === 0 ? "high" : "auto"}
              />
            </div>
          );
          return b.link ? (
            <Link key={b.id} href={b.link} className="shrink-0">
              {inner}
            </Link>
          ) : (
            <div key={b.id} className="shrink-0">
              {inner}
            </div>
          );
        })}
      </div>
    </section>
  );
}
