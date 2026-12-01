import Link from "next/link";
import { notFound } from "next/navigation";
import { LocaleDate } from "@/components/ui/locale-date";
import { Card } from "@/components/ui/card";
import { OrderDetailPanel } from "@/components/admin/order-detail-panel";
import { money } from "@/lib/i18n/display";
import { prisma } from "@/server/db/prisma";
import { paymentStatusLabel } from "@/lib/admin/status-labels";
import { t } from "@/lib/i18n";
import { getAdminRscI18n } from "@/lib/i18n/admin-server-i18n";

type Props = { params: Promise<{ id: string }> };

export default async function AdminOrderDetailPage({ params }: Props) {
  const { st, locale, money, qty, date } = await getAdminRscI18n();
  const { id } = await params;
  const item = await prisma.order.findUnique({
    where: { id },
    include: {
      items: true,
      payments: true,
      statusEvents: { orderBy: { createdAt: "desc" } },
      notes: { include: { staff: { select: { name: true } } }, orderBy: { createdAt: "desc" } },
    },
  });
  if (!item) notFound();
  const address = item.addressSnapshot as {
    recipientName?: string;
    line?: string;
    province?: string;
    city?: string;
  };
  return (
    <div className="space-y-4">
      <Link href="/admin/orders" className="text-sm text-[var(--color-primary)] underline">
        {st("admin.orders.back")}
      </Link>
      <h1 className="text-2xl font-bold">
        {st("admin.orders.detail")} {item.number}
      </h1>
      {item.needsManualAction && (
        <p className="rounded bg-amber-50 p-2 text-sm text-amber-800">{item.manualActionNote}</p>
      )}
      <Card>
        <dl className="grid gap-2 text-sm sm:grid-cols-2">
          <div>
            <dt>{st("auth.customer.phoneLabel")}</dt>
            <dd dir="ltr">{item.phone}</dd>
          </div>
          <div>
            <dt>{st("checkout.grandTotal")}</dt>
            <dd>{money(item.grandTotal)}</dd>
          </div>
          <div>
            <dt>{st("inventory.logWhen")}</dt>
            <dd>
              <LocaleDate value={item.createdAt} withTime />
            </dd>
          </div>
          <div className="sm:col-span-2">
            <dt>{st("checkout.address")}</dt>
            <dd>
              {address.recipientName} — {address.province}, {address.city} — {address.line}
            </dd>
          </div>
        </dl>
        <ul className="mt-4 divide-y divide-gray-100 text-sm">
          {item.items.map((line) => (
            <li key={line.id} className="flex justify-between py-2">
              <span>
                {line.productName} × {line.quantity}
              </span>
              <span>{money(line.lineTotal)}</span>
            </li>
          ))}
        </ul>
      </Card>
      <Card>
        <OrderDetailPanel
          orderId={item.id}
          orderNumber={item.number}
          status={item.status}
          trackingCode={item.trackingCode}
          events={item.statusEvents.map((e) => ({
            id: e.id,
            toStatus: e.toStatus,
            note: e.note,
            createdAt: e.createdAt.toISOString(),
          }))}
          notes={item.notes}
        />
      </Card>
      <Card>
        <h2 className="font-semibold">{st("admin.payments.title")}</h2>
        <ul className="text-sm">
          {item.payments.map((p) => (
            <li key={p.id} className="flex flex-wrap gap-2">
              <LocaleDate value={p.createdAt} withTime className="text-gray-500" />
              <span>
                {p.provider} — {paymentStatusLabel(p.status)} — {money(p.amount)}
              </span>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
