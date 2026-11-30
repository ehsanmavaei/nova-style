import { PaymentProvider, PaymentStatus } from "@prisma/client";
import { prisma } from "@/server/db/prisma";
import { applyVerifiedPayment } from "./apply-verified-payment";
import { zarinpalVerifyPayment } from "./zarinpal";
import { sendOrderSms } from "@/server/sms/order-sms";
import { localizePaymentRedirect } from "./localize-payment-redirect";

type CallbackResult = { ok: boolean; redirect: string };

type CallbackOpts = { cookieHeader?: string | null };

async function payRedirect(
  pathWithQuery: string,
  opts: CallbackOpts & { customerId?: string | null },
): Promise<string> {
  return localizePaymentRedirect(pathWithQuery, {
    customerId: opts.customerId,
    cookieHeader: opts.cookieHeader,
  });
}

export async function handleZarinpalCallback(
  searchParams: URLSearchParams,
  opts: CallbackOpts = {},
): Promise<CallbackResult> {
  const authority = searchParams.get("Authority") ?? searchParams.get("authority");
  const status = searchParams.get("Status") ?? searchParams.get("status");
  if (!authority) {
    return { ok: false, redirect: await payRedirect("/checkout?pay=invalid", opts) };
  }
  if (status && status !== "OK" && status !== "ok") {
    return {
      ok: false,
      redirect: await payRedirect(
        `/checkout?pay=cancel&authority=${encodeURIComponent(authority)}`,
        opts,
      ),
    };
  }

  const payment = await prisma.payment.findFirst({
    where: { provider: PaymentProvider.ZARINPAL, authority },
    include: { order: true },
  });
  if (!payment) {
    return { ok: false, redirect: await payRedirect("/checkout?pay=notfound", opts) };
  }

  const customerId = payment.order.customerId;
  const redirectOpts = { ...opts, customerId };

  if (payment.status === PaymentStatus.VERIFIED) {
    return {
      ok: true,
      redirect: await payRedirect(
        `/checkout/success?number=${encodeURIComponent(payment.order.number)}&paid=1`,
        redirectOpts,
      ),
    };
  }

  const settings = await prisma.storeSettings.findUnique({ where: { id: 1 } });
  const testMode = settings?.paymentTestMode ?? true;
  const merchantId =
    process.env.ZARINPAL_MERCHANT_ID ??
    (testMode ? "00000000-0000-0000-0000-000000000000" : "");
  if (!merchantId) {
    return { ok: false, redirect: await payRedirect("/checkout?pay=config", redirectOpts) };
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
    await sendOrderSms(payment.order.phone, "PAYMENT_FAILED", {
      id: payment.order.id,
      number: payment.order.number,
      grandTotal: payment.order.grandTotal,
      locale: payment.order.locale === "en" ? "en" : "fa",
    });
    return {
      ok: false,
      redirect: await payRedirect(
        `/checkout/success?number=${encodeURIComponent(payment.order.number)}&orderId=${encodeURIComponent(payment.orderId)}&paid=0`,
        redirectOpts,
      ),
    };
  }

  await prisma.payment.update({
    where: { id: payment.id },
    data: { refId: String(verified.refId) },
  });
  await applyVerifiedPayment(payment.id);
  return {
    ok: true,
    redirect: await payRedirect(
      `/checkout/success?number=${encodeURIComponent(payment.order.number)}&paid=1`,
      redirectOpts,
    ),
  };
}