import { Link } from "@/i18n/navigation";
import { Badge } from "@/components/ui/badge";
import { FaDate } from "@/components/ui/fa-date";
import { getCurrentCustomer } from "@/server/auth/get-customer";
import { prisma } from "@/server/db/prisma";
import { t } from "@/lib/i18n";

export default async function AccountReviewsPage() {
  const customer = await getCurrentCustomer();
  if (!customer) return null;
  const items = await prisma.review.findMany({
    where: { customerId: customer.id },
    orderBy: { createdAt: "desc" },
    include: { product: { select: { name: true, slug: true } } },
  });

  return (
    <section className="space-y-4">
      <h2 className="text-lg font-semibold">{t("account.reviewsList.title")}</h2>
      {items.length === 0 ? (
        <p className="text-sm text-gray-600">{t("account.reviewsList.empty")}</p>
      ) : (
        <ul className="space-y-3 text-sm">
          {items.map((r) => (
            <li key={r.id} className="rounded border border-gray-200 p-3">
              <Link href={`/p/${r.product.slug}`} className="font-medium text-[var(--color-primary)]">
                {r.product.name}
              </Link>
              <p className="mt-1">
                {"★".repeat(r.rating)} — {t(`account.reviewsList.status.${r.status}` as "account.reviewsList.status.PENDING")}
              </p>
              {r.title && <p className="font-semibold">{r.title}</p>}
              {r.body && <p className="text-gray-700">{r.body}</p>}
              {r.orderItemId && <Badge variant="success">{t("reviews.verifiedBadge")}</Badge>}
              <FaDate value={r.createdAt} withTime className="mt-2 block text-xs text-gray-500" />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
