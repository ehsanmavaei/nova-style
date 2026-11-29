import { notFound } from "next/navigation";
import { LocaleDate } from "@/components/ui/locale-date";
import { PrintButton } from "@/components/admin/print-button";
import { money } from "@/lib/i18n/display";
import { prisma } from "@/server/db/prisma";
import { t } from "@/lib/i18n";
import { getAdminRscI18n } from "@/lib/i18n/admin-server-i18n";

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ thermal?: string }> };

export default async function OrderInvoicePage({ params, searchParams }: Props) {
  const { st, locale, money, qty, date } = await getAdminRscI18n();
  const { id } = await params;
  const sp = await searchParams;
  const thermal = sp.thermal === "1";
  const order = await prisma.order.findUnique({
    where: { id },
    include: { items: true },
  });
  const settings = await prisma.storeSettings.findUnique({ where: { id: 1 } });
  if (!order) notFound();
  const address = order.addressSnapshot as { recipientName?: string; line?: string; province?: string; city?: string };
  return (
    <main className={thermal ? "invoice-thermal mx-auto bg-white p-2 text-xs" : "invoice-a4 mx-auto bg-white p-8"}>
      <style>{`
        @media print {
          body { background: white; }
          .no-print { display: none; }
        }
        .invoice-a4 { max-width: 210mm; font-size: 14px; }
        .invoice-thermal { max-width: 80mm; font-family: monospace; }
        .invoice-thermal table { width: 100%; }
      `}</style>
      <div className="no-print">
        <PrintButton />
      </div>
      <h1>{settings?.storeName ?? st("app.name")}</h1>
      <p>
        {st("admin.orders.invoiceTitle")} {order.number} — <LocaleDate value={order.createdAt} withTime />
      </p>
      <p>
        {address.recipientName} — {address.province}, {address.city}
        <br />
        {address.line}
      </p>
      <table className="mt-4 w-full border-collapse">
        <tbody>
          {order.items.map((line) => (
            <tr key={line.id} className="border-b border-gray-200">
              <td className="py-1">{line.productName}</td>
              <td className="py-1 text-end">{line.quantity}</td>
              <td className="py-1 text-end">{money(line.lineTotal)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-4 font-bold">{st("checkout.grandTotal")}: {money(order.grandTotal)}</p>
    </main>
  );
}
