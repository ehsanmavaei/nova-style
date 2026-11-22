import { OrderStatus, PaymentProvider, PaymentStatus } from "@prisma/client";
import { prisma } from "@/server/db/prisma";
import { zarinpalRequestPayment } from "./zarinpal";
import { getMessagesForLocale } from "@/lib/i18n/messages";
import { enterRequestI18n } from "@/lib/i18n/request-store";
import { resolveCheckoutLocaleForCustomer } from "@/lib/i18n/resolve-locale";
import { t } from "@/lib/i18n";

export class PaymentStartError extends Error {
  constructor(
    readonly code: string,
    readonly status = 400,
  ) {
    super(code);
  }
}

function appUrl(): string {
  const u = process.env.APP_URL;
  if (!u) throw new PaymentStartError("app_url_missing", 500);
  return u.replace(/\/$/, "");
}

export async function startOrderPayment(orderId: string, customerId: string) {
  const order = await prisma.order.findFirst({
    where: { id: orderId, customerId },
  });
  if (!order) {
    throw new PaymentStartError("order_not_found", 404);
  }
  if (order.status !== OrderStatus.PENDING_PAYMENT) {
    throw new PaymentStartError("order_not_payable", 409);
  }
  if (order.paymentExpiresAt && order.paymentExpiresAt < new Date()) {
    throw new PaymentStartError("reservation_expired", 409);
  }

  const existing = await prisma.payment.findFirst({
    where: { orderId, status: PaymentStatus.PENDING, provider: PaymentProvider.ZARINPAL },
    orderBy: { createdAt: "desc" },
  });
  if (existing?.authority) {
    const settings = await prisma.storeSettings.findUnique({ where: { id: 1 } });
    const testMode = settings?.paymentTestMode ?? true;
    const base = testMode ? "https://sandbox.zarinpal.com" : "https://www.zarinpal.com";
    return {
      paymentId: existing.id,
      paymentUrl: `${base}/pg/StartPay/${existing.authority}`,
    };
  }

  const settings = await prisma.storeSettings.findUnique({ where: { id: 1 } });
  const testMode = settings?.paymentTestMode ?? true;
  const merchantId =
    process.env.ZARINPAL_MERCHANT_ID ??
    (testMode ? "00000000-0000-0000-0000-000000000000" : "");
  if (!merchantId || merchantId.length !== 36) {
    throw new PaymentStartError("payment_not_configured", 503);
  }

  const callbackUrl = `${appUrl()}/api/payments/zarinpal/callback`;
  const payLocale = await resolveCheckoutLocaleForCustomer(customerId);
  enterRequestI18n({ locale: payLocale, messages: getMessagesForLocale(payLocale) });
  const req = await zarinpalRequestPayment({
    merchantId,
    amountToman: order.grandTotal,
    description: t("payment.description", { number: order.number }),
    callbackUrl,
    mobile: order.phone,
    orderId: order.id,
    testMode,
  });
  if (!req.ok) {
    throw new PaymentStartError("gateway_error", 502);
  }

  const payment = await prisma.payment.create({
    data: {
      orderId: order.id,
      provider: PaymentProvider.ZARINPAL,
      status: PaymentStatus.PENDING,
      amount: order.grandTotal,
      authority: req.authority,
    },
  });

  return { paymentId: payment.id, paymentUrl: req.paymentUrl };
}
