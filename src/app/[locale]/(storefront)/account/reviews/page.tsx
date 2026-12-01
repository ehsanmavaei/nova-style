import { Link } from "@/i18n/navigation";
import { Badge } from "@/components/ui/badge";
import { FaDate } from "@/components/ui/fa-date";
import { getCurrentCustomer } from "@/server/auth/get-customer";
import { localizeProductText, groupProductTranslations } from "@/server/content/product";
import { bindRequestI18nFromParam } from "@/lib/i18n/locale-param";
import { prisma } from "@/server/db/prisma";
import { translationLocalesForQuery } from "@/server/content/translation-locales";
import { getContentPrimaryLocale } from "@/server/settings/locale-mode";
import { t } from "@/lib/i18n";

type Props = { params: Promise<{ locale: string }> };

export default async function AccountReviewsPage({ params }: Props) {
  const locale = bindRequestI18nFromParam((await params).locale);
  const customer = await getCurrentCustomer();
  if (!customer) return null;
  const contentPrimary = await getContentPrimaryLocale();
  const items = await prisma.review.findMany({
    where: { customerId: customer.id },
    orderBy: { createdAt: "desc" },
    include: {
      product: {
        select: {
          id: true,
          slug: true,
          name: true,
          shortDescription: true,
          description: true,
          seoTitle: true,
          seoDescription: true,
          normalizedName: true,
          translations: { where: { locale: { in: translationLocalesForQuery(locale, contentPrimary) } } },
        },
      },
    },
  });

  return (
    <section className="space-y-4">
      <h2 className="text-lg font-semibold">{t("account.reviewsList.title")}</h2>
      {items.length === 0 ? (
        <p className="text-sm text-gray-600">{t("account.reviewsList.empty")}</p>
      ) : (
        <ul className="space-y-3 text-sm">
          {items.map((r) => {
            const trans = groupProductTranslations(
              r.product.translations.map((tr) => ({ ...tr, productId: r.product.id })),
              locale,
              contentPrimary,
            );
            const text = localizeProductText(
              r.product.slug,
              locale,
              trans.get(r.product.id),
              r.product,
              contentPrimary,
            );
            return (
            <li key={r.id} className="rounded border border-gray-200 p-3">
              <Link href={`/p/${text.storefrontSlug}`} className="font-medium text-[var(--color-primary)]">
                {text.name}
              </Link>
              <p className="mt-1">
                {"★".repeat(r.rating)} — {t(`account.reviewsList.status.${r.status}` as "account.reviewsList.status.PENDING")}
              </p>
              {r.title && <p className="font-semibold">{r.title}</p>}
              {r.body && <p className="text-gray-700">{r.body}</p>}
              {r.orderItemId && <Badge variant="success">{t("reviews.verifiedBadge")}</Badge>}
              <FaDate value={r.createdAt} withTime className="mt-2 block text-xs text-gray-500" />
            </li>
          );
          })}
        </ul>
      )}
    </section>
  );
}
