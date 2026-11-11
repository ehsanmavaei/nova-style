import { subscribeNewsletterAction } from "@/server/newsletter/subscribe-action";
import { t } from "@/lib/i18n";

export function NewsletterSection({ flash }: { flash?: string | null }) {
  const message =
    flash === "ok"
      ? t("newsletter.subscribed")
      : flash === "invalid"
        ? t("errors.generic")
        : flash === "rate"
          ? t("auth.customer.rateLimit")
          : null;

  return (
    <section className="border-t border-gray-200 bg-gray-50 py-8">
      <div className="mx-auto max-w-6xl px-4">
        <h2 className="text-lg font-semibold">{t("newsletter.title")}</h2>
        <p className="mt-1 text-sm text-gray-600">{t("newsletter.hint")}</p>
        <form action={subscribeNewsletterAction} className="mt-4 flex max-w-md flex-wrap gap-2">
          <input
            name="phone"
            placeholder={t("newsletter.phonePlaceholder")}
            dir="ltr"
            className="min-h-10 flex-1 rounded-[var(--radius)] border border-gray-200 px-3 text-sm"
            required
          />
          <button
            type="submit"
            className="rounded-[var(--radius)] bg-[var(--color-primary)] px-4 py-2 text-sm font-medium text-white"
          >
            {t("newsletter.submit")}
          </button>
        </form>
        {message && <p className="mt-2 text-sm text-green-700">{message}</p>}
      </div>
    </section>
  );
}
