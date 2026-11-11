export type IntegrationKey =
  | "sms"
  | "payment"
  | "telegram"
  | "sentry"
  | "webhookEncryption";

export function getIntegrationStatus(): Record<IntegrationKey, "configured" | "missing"> {
  const sms =
    process.env.SMS_PROVIDER === "kavenegar"
      ? Boolean(process.env.KAVENEGAR_API_KEY && process.env.KAVENEGAR_SENDER)
      : process.env.SMS_PROVIDER === "melipayamak"
        ? Boolean(process.env.MELIPAYAMAK_USERNAME && process.env.MELIPAYAMAK_PASSWORD)
        : process.env.SMS_PROVIDER === "dev";

  return {
    sms: sms ? "configured" : "missing",
    payment: process.env.ZARINPAL_MERCHANT_ID ? "configured" : "missing",
    telegram:
      process.env.TELEGRAM_BOT_TOKEN && process.env.TELEGRAM_CHAT_ID
        ? "configured"
        : "missing",
    sentry: process.env.SENTRY_DSN ? "configured" : "missing",
    webhookEncryption: process.env.WEBHOOK_ENCRYPTION_KEY ? "configured" : "missing",
  };
}
