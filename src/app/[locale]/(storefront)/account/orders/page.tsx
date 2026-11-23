import { Link } from "@/i18n/navigation";
import { FaDate } from "@/components/ui/fa-date";
import { bindRequestI18nFromParam } from "@/lib/i18n/locale-param";
import { t, money } from "@/lib/i18n";
import { getCurrentCustomer } from "@/server/auth/get-customer";
import { prisma } from "@/server/db/prisma";

function statusLabel(status: string) {
  return t(`account.orders.status.${status}` as "account.orders.status.PENDING_PAYMENT");
}

type Props = { params: Promise<{ locale: string }> };

export default async function AccountOrdersPage({ params }: Props) {
  bindRequestI18nFromParam((await params).locale);
  const customer = await getCurrentCustomer();
  if (!customer) return null;
  const orders = await prisma.order.findMany({
    where: { customerId: customer.id },
    orderBy: { createdAt: "desc" },
    take: 50,
  });

  return (
    <section className="space-y-4">
      <h2 className="text-lg font-semibold">{t("account.orders.title")}</h2>
      {orders.length === 0 ? (
        <p className="text-sm text-gray-600">{t("account.orders.empty")}</p>
      ) : (
        <ul className="divide-y divide-gray-100 text-sm">
          {orders.map((o) => (
            <li key={o.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
              <div>
                <Link href={`/account/orders/${o.id}`} className="font-medium text-[var(--color-primary)]">
                  {t("account.orders.number")} {o.number}
                </Link>
                <p className="text-gray-600">{statusLabel(o.status)}</p>
                <FaDate value={o.createdAt} withTime className="text-xs text-gray-500" />
              </div>
              <span>{money(o.grandTotal)}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
