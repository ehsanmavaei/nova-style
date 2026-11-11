import Link from "next/link";

type Props = {
  handle?: string | null;
  instagramUrl?: string | null;
};

export function NovaInstagramStrip({ handle, instagramUrl }: Props) {
  const display = handle?.replace(/^@/, "") ?? "Nova.style.shop";
  const href = instagramUrl ?? `https://instagram.com/${display}`;

  return (
    <section className="relative overflow-hidden rounded-3xl bg-[var(--surface-muted)] px-4 py-8 md:px-10 md:py-10">
      <WavyBg />
      <div className="relative z-10 flex flex-col items-center gap-5 md:flex-row md:items-center md:justify-between">
        <p className="max-w-xl text-center text-base leading-8 text-gray-800 md:text-start md:text-lg">
          یه عالمه استایل ترند و جدید تو پیجمون منتظرته!
        </p>
        <Link
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2.5 rounded-2xl bg-white px-5 py-3 text-sm font-medium text-[var(--color-primary)] shadow-sm ring-1 ring-gray-100 transition hover:ring-[var(--color-primary)]"
        >
          <InstagramIcon />
          <span dir="ltr">{display}</span>
        </Link>
      </div>
    </section>
  );
}

function InstagramIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden className="text-[var(--color-primary)]">
      <rect x="3" y="3" width="18" height="18" rx="5" stroke="currentColor" strokeWidth="1.4" />
      <circle cx="12" cy="12" r="4" stroke="currentColor" strokeWidth="1.4" />
      <circle cx="17.2" cy="6.8" r="1" fill="currentColor" />
    </svg>
  );
}

function WavyBg() {
  return (
  <>
    <svg
      className="pointer-events-none absolute inset-x-0 top-0 h-24 w-full opacity-50"
      viewBox="0 0 1440 120"
      preserveAspectRatio="none"
      aria-hidden
    >
      <path
        fill="#e8ebf0"
        d="M0,60 C240,100 480,20 720,55 C960,90 1200,35 1440,70 L1440,0 L0,0 Z"
      />
      <path
        fill="#f0f2f5"
        d="M0,85 C200,40 420,95 680,60 C940,25 1180,80 1440,45 L1440,120 L0,120 Z"
      />
    </svg>
    <svg
      className="pointer-events-none absolute inset-x-0 bottom-0 h-20 w-full opacity-60"
      viewBox="0 0 1440 80"
      preserveAspectRatio="none"
      aria-hidden
    >
      <path
        fill="#e4e7ec"
        d="M0,45 C180,70 360,25 540,50 C720,75 900,30 1080,55 C1260,80 1350,40 1440,65 L1440,80 L0,80 Z"
      />
    </svg>
  </>
  );
}
