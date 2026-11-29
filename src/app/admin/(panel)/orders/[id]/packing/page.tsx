import { notFound } from "next/navigation";
import { PrintButton } from "@/components/admin/print-button";
import { prisma } from "@/server/db/prisma";
import { t } from "@/lib/i18n";
import { getAdminRscI18n } from "@/lib/i18n/admin-server-i18n";

type Props = { params: Promise<{ id: string }> };

export default async function OrderPackingSlipPage({ params }: Props) {
  const { st, locale, money, qty, date } = await getAdminRscI18n();
  const { id } = await params;
  const order = await prisma.order.findUnique({ where: { id }, include: { items: true } });
  if (!order) notFound();
  const address = order.addressSnapshot as { recipientName?: string; phone?: string; line?: string; city?: string };
  return (
    <main className="invoice-a4 mx-auto max-w-[210mm] bg-white p-8 text-sm">
      <style>{`@media print { .no-print { display: none; } }`}</style>
      <div className="no-print">
        <PrintButton />
      </div>
      <h1 className="text-lg font-bold">{st("admin.orders.packingTitle")}</h1>
      <p>{st("admin.orders.number")}: {order.number}</p>
      <p>{address.recipientName}</p>
      <p dir="ltr">{address.phone}</p>
      <p>{address.city} — {address.line}</p>
      <ul className="mt-4 list-disc ps-5">
        {order.items.map((line) => (
          <li key={line.id}>
            {line.productName} ({line.sku}) × {line.quantity}
          </li>
        ))}
      </ul>
    </main>
  );
}
