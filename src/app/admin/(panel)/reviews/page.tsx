import { LocaleDate } from "@/components/ui/locale-date";
import { ReviewModerateButtons } from "@/components/admin/review-moderate-buttons";
import { Badge } from "@/components/ui/badge";
import { prisma } from "@/server/db/prisma";
import { t } from "@/lib/i18n";
import { getAdminRscI18n } from "@/lib/i18n/admin-server-i18n";

export default async function AdminReviewsPage() {
  const { st, locale, money, qty, date } = await getAdminRscI18n();
  const items = await prisma.review.findMany({
    where: { status: "PENDING" },
    orderBy: { createdAt: "desc" },
    take: 50,
    include: {
      product: { select: { name: true } },
      customer: { select: { phone: true } },
    },
  });

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">{st("admin.content.reviews.title")}</h1>
      <ul className="space-y-3 text-sm">
        {items.map((r) => (
          <li key={r.id} className="rounded border border-gray-200 bg-white p-3">
            <p className="font-medium">
              {r.product.name} — {"★".repeat(r.rating)}
            </p>
            <p dir="ltr">{r.customer.phone}</p>
            {r.title && <p>{r.title}</p>}
            {r.body && <p className="text-gray-700">{r.body}</p>}
            <LocaleDate value={r.createdAt} withTime className="mt-1 block text-xs text-gray-500" />
            {r.orderItemId && <Badge variant="success">{st("reviews.verifiedBadge")}</Badge>}
            <ReviewModerateButtons reviewId={r.id} />
          </li>
        ))}
      </ul>
    </div>
  );
}
