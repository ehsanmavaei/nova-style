import { Link } from "@/i18n/navigation";
import { FaDate } from "@/components/ui/fa-date";
import { getCurrentCustomer } from "@/server/auth/get-customer";
import { prisma } from "@/server/db/prisma";
import { t } from "@/lib/i18n";
import { bindRequestI18nFromParam } from "@/lib/i18n/locale-param";

export default async function AccountReturnsPage({ params }: { params: Promise<{ locale: string }> }) {
  bindRequestI18nFromParam((await params).locale);
  const customer = await getCurrentCustomer();
  if (!customer) return null;
  const items = await prisma.returnRequest.findMany({
    where: { customerId: customer.id },
    orderBy: { createdAt: "desc" },
    include: { order: { select: { number: true, id: true } } },
  });

  return (
    <section className="space-y-4">
      <h2 className="text-lg font-semibold">{t("account.returns.title")}</h2>
      {items.length === 0 ? (
        <p className="text-sm text-gray-600">{t("account.returns.empty")}</p>
      ) : (
        <ul className="space-y-3 text-sm">
          {items.map((r) => (
            <li key={r.id} className="rounded border border-gray-200 p-3">
              <p>
                {t("account.orders.number")}{" "}
                <Link href={`/account/orders/${r.order.id}`} className="text-[var(--color-primary)]">
                  {r.order.number}
                </Link>
              </p>
              <p>{t(`account.returns.status.${r.status}` as "account.returns.status.PENDING")}</p>
              {r.reason && <p className="text-gray-600">{r.reason}</p>}
              <FaDate value={r.createdAt} withTime className="mt-2 block text-xs text-gray-500" />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
