import { LocaleDate } from "@/components/ui/locale-date";
import { prisma } from "@/server/db/prisma";
import { paymentStatusLabel } from "@/lib/admin/status-labels";
import { money } from "@/lib/i18n/display";
import { t } from "@/lib/i18n";
import { getAdminRscI18n } from "@/lib/i18n/admin-server-i18n";

export default async function AdminPaymentsPage() {
  const { st, locale, money, qty, date } = await getAdminRscI18n();
  const items = await prisma.payment.findMany({
    orderBy: { createdAt: "desc" },
    take: 50,
    include: { order: { select: { number: true, phone: true } } },
  });
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">{st("admin.payments.title")}</h1>
      <ul className="divide-y divide-gray-100 rounded border border-gray-200 bg-white text-sm">
        {items.map((p) => (
          <li key={p.id} className="flex flex-wrap justify-between gap-2 px-3 py-2">
            <span>
              {p.order.number} — {p.provider} — {paymentStatusLabel(p.status)}
            </span>
            <span className="flex flex-wrap items-center gap-2">
              <LocaleDate value={p.createdAt} withTime className="text-gray-500" />
              <span>{money(p.amount)}</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
