import Link from "next/link";
import type { ReactNode } from "react";
import type { StoreSettings } from "@prisma/client";
import type { StoreFooterGroup } from "@/lib/storefront/nav-types";

type Props = {
  settings: StoreSettings | null;
  groups: StoreFooterGroup[];
};

const ABOUT_COPY =
  "از سال ۱۴۰۰ در نوا استایل پوشاک با دوخت اصل، پارچه باکیفیت و مشاوره طراحی لباس عرضه می‌شود؛ هدف ما استایل روزمره شماست.";
const SOCIAL_LINE = "از طریق شبکه‌های اجتماعی روبه‌رو در هر ساعت از شبانه‌روز با ما در ارتباط باشید:";
const COPYRIGHT = "تمامی حقوق مادی و معنوی این وب‌سایت برای مجموعه نوا استایل محفوظ است.";

export function StoreFooter({ settings, groups }: Props) {
  const storeName = settings?.storeName ?? "فروشگاه نوا استایل | Nova Style";
  const address = settings?.address?.split("|")[0]?.trim() ?? "اصفهان - میدان انقلاب";
  const hours = settings?.address?.includes("|")
    ? settings.address.split("|")[1]?.trim()
    : "شنبه تا پنجشنبه از ساعت ۹ صبح الی ۱۷";
  const phone = settings?.supportPhone ?? settings?.ownerPhone ?? "031-6193030";
  const instagram = settings?.instagram ?? "Nova.style.shop";
  const telegram = settings?.telegram;

  const serviceGroup = groups.find((g) => /خدمات/.test(g.title)) ?? groups[0];
  const popularGroup = groups.find((g) => /محبوب/.test(g.title)) ?? groups[1];

  return (
    <footer className="mt-10 overflow-hidden rounded-b-[1.75rem] bg-[var(--surface-muted)]">
      <div className="mx-auto max-w-[1320px] px-4 py-10 md:px-8 md:py-12">
        <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)] lg:gap-10">
          <div className="space-y-3 md:col-span-2 lg:col-span-1">
            <p className="text-base font-semibold text-gray-900">{storeName}</p>
            <p className="text-sm leading-7 text-gray-600">{ABOUT_COPY}</p>
          </div>
          <div className="grid grid-cols-2 gap-8 md:col-span-2 lg:col-span-2 lg:grid-cols-2 lg:gap-10">
            {serviceGroup ? (
              <FooterLinkColumn title={serviceGroup.title} links={serviceGroup.links} />
            ) : null}
            {popularGroup ? (
              <FooterLinkColumn title={popularGroup.title} links={popularGroup.links} />
            ) : null}
          </div>
          <div className="space-y-3 md:col-span-2 lg:col-span-1">
            <p className="text-sm font-semibold text-gray-900">اطلاعات تماس</p>
            <ul className="space-y-2.5 text-sm leading-7 text-gray-600">
              <BulletItem>{address}</BulletItem>
              <BulletItem>
                <a href={`tel:${phone.replace(/\s/g, "")}`} className="hover:text-[var(--color-primary)]">
                  {phone}
                </a>
              </BulletItem>
              <BulletItem>{hours}</BulletItem>
            </ul>
          </div>
        </div>
        <div className="mt-8 flex flex-col gap-4 border-t border-gray-200/80 pt-6 md:flex-row md:items-center md:justify-between">
          <p className="text-sm text-gray-600">{SOCIAL_LINE}</p>
          <div className="flex items-center gap-3">
            <SocialLink
              href={instagram.startsWith("http") ? instagram : `https://instagram.com/${instagram.replace(/^@/, "")}`}
              label="Instagram"
            >
              <SocialIcon kind="instagram" />
            </SocialLink>
            <SocialLink href={`https://wa.me/${phone.replace(/\D/g, "")}`} label="WhatsApp">
              <SocialIcon kind="whatsapp" />
            </SocialLink>
            {telegram ? (
              <SocialLink
                href={telegram.startsWith("http") ? telegram : `https://t.me/${telegram.replace(/^@/, "")}`}
                label="Telegram"
              >
                <SocialIcon kind="telegram" />
              </SocialLink>
            ) : (
              <SocialLink href="https://t.me/NovaStyleShop" label="Telegram">
                <SocialIcon kind="telegram" />
              </SocialLink>
            )}
          </div>
        </div>
      </div>
      <div className="bg-[var(--color-primary)] px-4 py-4 text-center text-sm leading-7 text-white">
        <p>{COPYRIGHT}</p>
      </div>
    </footer>
  );
}

function BulletItem({ children }: { children: ReactNode }) {
  return (
    <li className="flex items-start gap-2">
      <span className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--color-primary)]" aria-hidden />
      <span>{children}</span>
    </li>
  );
}

function FooterLinkColumn({ title, links }: { title: string; links: { label: string; href: string }[] }) {
  return (
    <div className="space-y-3">
      <p className="text-sm font-semibold text-gray-900">{title}</p>
      <ul className="space-y-2 text-sm text-gray-600">
        {links.map((l) => (
          <li key={l.href + l.label}>
            <Link href={l.href} className="hover:text-[var(--color-primary)]">
              {l.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

function SocialLink({ href, label, children }: { href: string; label: string; children: React.ReactNode }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={label}
      className="inline-flex h-9 w-9 items-center justify-center text-[var(--color-primary)] transition hover:opacity-80"
    >
      {children}
    </a>
  );
}

function SocialIcon({ kind }: { kind: "instagram" | "whatsapp" | "telegram" }) {
  if (kind === "instagram") {
    return (
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.35" aria-hidden>
        <rect x="4" y="4" width="16" height="16" rx="4" />
        <circle cx="12" cy="12" r="3.5" />
        <circle cx="17" cy="7" r="0.8" fill="currentColor" stroke="none" />
      </svg>
    );
  }
  if (kind === "whatsapp") {
    return (
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.35" aria-hidden>
        <path
          d="M12 4a8 8 0 00-7.1 11.8L4 20l4.2-1.2A8 8 0 1012 4z"
          strokeLinejoin="round"
        />
        <path d="M9.5 10.5c.5 2 2.5 4 4.5 4.5" strokeLinecap="round" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.35" aria-hidden>
      <path d="M5 12l14-6-6 14-2-5-6-3z" strokeLinejoin="round" />
    </svg>
  );
}
