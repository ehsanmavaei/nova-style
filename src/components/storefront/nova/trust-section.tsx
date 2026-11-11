import { NovaSectionHeading, NovaTitleIcon } from "@/components/storefront/nova/section-heading";

const ITEMS = [
  {
    title: "ارسال سریع",
    body: "ارسال به سراسر کشور حداکثر تا ۷ روز کاری.",
    icon: (
      <svg viewBox="0 0 32 32" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="1.35" aria-hidden>
        <path d="M4 13h14v11H4zM18 16h10v8H18z" />
        <path d="M8 9h10l4 4" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="9" cy="24" r="1.5" />
        <circle cx="23" cy="24" r="1.5" />
      </svg>
    ),
  },
  {
    title: "ضمانت کیفیت",
    body: "تضمین اصالت کالا و کیفیت پارچه و دوخت.",
    icon: (
      <svg viewBox="0 0 32 32" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="1.35" aria-hidden>
        <path d="M16 5l7 3v7c0 5.5-3.5 9.5-7 11-3.5-1.5-7-5.5-7-11V8l7-3z" />
        <path d="M12 16l2.5 2.5L20 12" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    title: "پرداخت امن",
    body: "خرید راحت با پرداخت آنلاین از درگاه‌های معتبر.",
    icon: (
      <svg viewBox="0 0 32 32" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="1.35" aria-hidden>
        <rect x="5" y="11" width="22" height="14" rx="2" />
        <path d="M5 16h22M9 21h5" strokeLinecap="round" />
        <path d="M19 8l3-2 2 4-5 1v2" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    title: "مرجوعی راحت",
    body: "تا ۷ روز امکان مرجوعی طبق شرایط اعلام‌شده.",
    icon: (
      <svg viewBox="0 0 32 32" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="1.35" aria-hidden>
        <path d="M21 11H9a5 5 0 000 10h8M11 11l-3-3M11 11l3 3" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
];

export function NovaTrustSection() {
  return (
    <section className="space-y-5 md:space-y-6">
      <NovaSectionHeading title="چرا از نوا استایل خرید کنیم؟" icon={<NovaTitleIcon />} />
      <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-4 md:gap-5">
        {ITEMS.map((item) => (
          <div
            key={item.title}
            className="flex flex-col items-center rounded-2xl bg-[var(--surface-muted)] px-2 pb-5 pt-0 text-center md:px-3"
          >
            <span className="-mt-1 mb-3 flex h-[3.25rem] w-[3.25rem] items-center justify-center rounded-full bg-white text-[var(--color-primary)] shadow-sm ring-1 ring-gray-100">
              {item.icon}
            </span>
            <h3 className="text-sm font-semibold text-gray-900">{item.title}</h3>
            <p className="mt-2 text-[0.78rem] leading-6 text-gray-600">{item.body}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
