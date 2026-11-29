import { LocaleDate } from "@/components/ui/locale-date";
import { ReturnResolveButtons } from "@/components/admin/return-resolve-buttons";
import { prisma } from "@/server/db/prisma";
import { t } from "@/lib/i18n";
import { getAdminRscI18n } from "@/lib/i18n/admin-server-i18n";

export default async function AdminReturnsPage() {
  const { st, locale, money, qty, date } = await getAdminRscI18n();
  const items = await prisma.returnRequest.findMany({
    where: { status: "PENDING" },
    orderBy: { createdAt: "desc" },
    take: 50,
    include: { order: { select: { number: true } }, customer: { select: { phone: true } } },
  });
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">{st("admin.returns.title")}</h1>
      <ul className="space-y-3 text-sm">
        {items.map((r) => (
          <li key={r.id} className="rounded border border-gray-200 bg-white p-3">
            <p>
              {r.order.number} — {r.customer.phone}
            </p>
            <p className="text-gray-600">{r.reason}</p>
            <LocaleDate value={r.createdAt} withTime className="mt-1 block text-xs text-gray-500" />
            <ReturnResolveButtons returnId={r.id} />
          </li>
        ))}
      </ul>
    </div>
  );
}
