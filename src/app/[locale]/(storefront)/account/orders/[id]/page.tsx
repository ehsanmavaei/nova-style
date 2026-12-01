import { Link } from "@/i18n/navigation";
import { notFound } from "next/navigation";
import { FaDate } from "@/components/ui/fa-date";
import { Card } from "@/components/ui/card";
import { getCurrentCustomer } from "@/server/auth/get-customer";
import { prisma } from "@/server/db/prisma";
import { isShopLocale, type ShopLocale } from "@/i18n/config";
import { localizeOrderTimelineNote } from "@/lib/order/timeline-note";
import { t, money } from "@/lib/i18n";

type Props = { params: Promise<{ id: string; locale: string }> };

function statusLabel(status: string) {
  return t(`account.orders.status.${status}` as "account.orders.status.PENDING_PAYMENT");
}

export default async function AccountOrderDetailPage({ params }: Props) {
  const customer = await getCurrentCustomer();
  if (!customer) return null;
  const { id, locale: localeParam } = await params;
  const locale = (isShopLocale(localeParam) ? localeParam : "fa") as ShopLocale;
  const order = await prisma.order.findFirst({
    where: { id, customerId: customer.id },
    include: {
      items: true,
      statusEvents: { orderBy: { createdAt: "asc" } },
    },
  });
  if (!order) notFound();

  return (
    <section className="space-y-4">
      <Link href="/account/orders" className="text-sm text-[var(--color-primary)] underline">
        {t("checkout.back")}
      </Link>
      <h2 className="text-lg font-semibold">
        {t("account.orders.detail")} {order.number}
      </h2>
      <Card className="p-4 text-sm">
        <p>
          {t("account.orders.statusLabel")}: {statusLabel(order.status)}
        </p>
        <p>
          {t("account.orders.total")}: {money(order.grandTotal)}
        </p>
        <p className="text-gray-600">
          <FaDate value={order.createdAt} withTime />
        </p>
        <ul className="mt-4 divide-y divide-gray-100">
          {order.items.map((line) => (
            <li key={line.id} className="flex justify-between py-2">
              <span>
                {line.productName} × {line.quantity}
              </span>
              <span>{money(line.lineTotal)}</span>
            </li>
          ))}
        </ul>
      </Card>
      <Card className="p-4">
        <h3 className="mb-3 font-semibold">{t("account.orders.timeline")}</h3>
        <ol className="space-y-3 border-s-2 border-gray-200 ps-4 text-sm">
          {order.statusEvents.map((ev) => (
            <li key={ev.id}>
              <p className="font-medium">{statusLabel(ev.toStatus)}</p>
              {ev.note ? (
                <p className="text-gray-600">
                  {localizeOrderTimelineNote(ev.note, locale, order.number) ?? ev.note}
                </p>
              ) : null}
              <FaDate value={ev.createdAt} withTime className="text-xs text-gray-500" />
            </li>
          ))}
        </ol>
      </Card>
    </section>
  );
}
