import { PaymentProvider, PaymentStatus } from "@prisma/client";
import { prisma } from "@/server/db/prisma";
import { applyVerifiedPayment } from "./apply-verified-payment";
import { zarinpalVerifyPayment } from "./zarinpal";
import { sendSmsTemplate } from "@/server/sms/send-template";

export async function handleZarinpalCallback(searchParams: URLSearchParams) {
  const authority = searchParams.get("Authority") ?? searchParams.get("authority");
  const status = searchParams.get("Status") ?? searchParams.get("status");
  if (!authority) {
    return { ok: false as const, redirect: "/checkout?pay=invalid" };
  }
  if (status && status !== "OK" && status !== "ok") {
    return { ok: false as const, redirect: `/checkout?pay=cancel&authority=${encodeURIComponent(authority)}` };
  }

  const payment = await prisma.payment.findFirst({
    where: { provider: PaymentProvider.ZARINPAL, authority },
    include: { order: true },
  });
  if (!payment) {
    return { ok: false as const, redirect: "/checkout?pay=notfound" };
  }
  if (payment.status === PaymentStatus.VERIFIED) {
    return {
      ok: true as const,
      redirect: `/checkout/success?number=${encodeURIComponent(payment.order.number)}&paid=1`,
    };
  }

  const settings = await prisma.storeSettings.findUnique({ where: { id: 1 } });
  const testMode = settings?.paymentTestMode ?? true;
  const merchantId =
    process.env.ZARINPAL_MERCHANT_ID ??
    (testMode ? "00000000-0000-0000-0000-000000000000" : "");
  if (!merchantId) {
    return { ok: false as const, redirect: "/checkout?pay=config" };
  }

  const verified = await zarinpalVerifyPayment({
    merchantId,
    amountToman: payment.amount,
    authority,
    testMode,
  });
  if (!verified.ok) {
    await prisma.payment.update({
      where: { id: payment.id },
      data: { status: PaymentStatus.FAILED, failureReason: verified.message },
    });
    await sendSmsTemplate(payment.order.phone, "PAYMENT_FAILED", {
      number: payment.order.number,
    });
    return {
      ok: false as const,
      redirect: `/checkout/success?number=${encodeURIComponent(payment.order.number)}&orderId=${encodeURIComponent(payment.orderId)}&paid=0`,
    };
  }

  await prisma.payment.update({
    where: { id: payment.id },
    data: { refId: String(verified.refId) },
  });
  await applyVerifiedPayment(payment.id);
  return {
    ok: true as const,
    redirect: `/checkout/success?number=${encodeURIComponent(payment.order.number)}&paid=1`,
  };
}
