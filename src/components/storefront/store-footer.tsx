import { Link } from "@/i18n/navigation";
import type { ReactNode } from "react";
import type { StoreSettings } from "@prisma/client";
import type { StoreFooterGroup } from "@/lib/storefront/nav-types";

type Props = {
  settings: StoreSettings | null;
  groups: StoreFooterGroup[];
};

function text(value: string | null | undefined): string {
  return value?.trim() ?? "";
}

export function StoreFooter({ settings, groups }: Props) {
  const storeName = text(settings?.storeName);
  const about = text(settings?.defaultSeoDescription);
  const addressParts = (settings?.address ?? "").split("|");
  const address = text(addressParts[0]);
  const hours = text(addressParts[1]);
  const phone = text(settings?.supportPhone) || text(settings?.ownerPhone);
  const instagram = text(settings?.instagram);
  const telegram = text(settings?.telegram);

  const showAbout = Boolean(storeName || about);
  const showContact = Boolean(address || phone || hours);
  const instagramHref = instagram
    ? instagram.startsWith("http")
      ? instagram
      : `https://instagram.com/${instagram.replace(/^@/, "")}`
    : "";
  const telegramHref = telegram
    ? telegram.startsWith("http")
      ? telegram
      : `https://t.me/${telegram.replace(/^@/, "")}`
    : "";
  const whatsappHref = phone ? `https://wa.me/${phone.replace(/\D/g, "")}` : "";
  const showSocial = Boolean(instagramHref || telegramHref || whatsappHref);

  const serviceGroup = groups.find((g) => /خدمات/.test(g.title)) ?? groups[0];
  const popularGroup = groups.find((g) => /محبوب/.test(g.title)) ?? groups[1];

  return (
    <footer className="mt-10 overflow-hidden rounded-b-[1.75rem] bg-[var(--surface-muted)]">
      <div className="mx-auto max-w-[1320px] px-4 py-10 md:px-8 md:py-12">
        <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)] lg:gap-10">
          {showAbout ? (
            <div className="space-y-3 md:col-span-2 lg:col-span-1">
              {storeName ? <p className="text-base font-semibold text-gray-900">{storeName}</p> : null}
              {about ? <p className="text-sm leading-7 text-gray-600">{about}</p> : null}
            </div>
          ) : null}
          <div className="grid grid-cols-2 gap-8 md:col-span-2 lg:col-span-2 lg:grid-cols-2 lg:gap-10">
            {serviceGroup ? (
              <FooterLinkColumn title={serviceGroup.title} links={serviceGroup.links} />
            ) : null}
            {popularGroup && popularGroup !== serviceGroup ? (
              <FooterLinkColumn title={popularGroup.title} links={popularGroup.links} />
            ) : null}
          </div>
          {showContact ? (
            <div className="space-y-3 md:col-span-2 lg:col-span-1">
              <p className="text-sm font-semibold text-gray-900">اطلاعات تماس</p>
              <ul className="space-y-2.5 text-sm leading-7 text-gray-600">
                {address ? <BulletItem>{address}</BulletItem> : null}
                {phone ? (
                  <BulletItem>
                    <a href={`tel:${phone.replace(/\s/g, "")}`} className="hover:text-[var(--color-primary)]">
                      {phone}
                    </a>
                  </BulletItem>
                ) : null}
                {hours ? <BulletItem>{hours}</BulletItem> : null}
              </ul>
            </div>
          ) : null}
        </div>
        {showSocial ? (
          <div className="mt-8 flex items-center gap-3 border-t border-gray-200/80 pt-6">
            {instagramHref ? (
              <SocialLink href={instagramHref} label="Instagram">
                <SocialIcon kind="instagram" />
              </SocialLink>
            ) : null}
            {whatsappHref ? (
              <SocialLink href={whatsappHref} label="WhatsApp">
                <SocialIcon kind="whatsapp" />
              </SocialLink>
            ) : null}
            {telegramHref ? (
              <SocialLink href={telegramHref} label="Telegram">
                <SocialIcon kind="telegram" />
              </SocialLink>
            ) : null}
          </div>
        ) : null}
      </div>
      {storeName ? (
        <div className="bg-[var(--color-primary)] px-4 py-4 text-center text-sm leading-7 text-white">
          <p>{storeName}</p>
        </div>
      ) : null}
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
