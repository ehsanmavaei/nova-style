import argon2 from "argon2";
import { OtpPurpose } from "@prisma/client";
import { prisma } from "@/server/db/prisma";
import { getRedis, hasRedis } from "@/server/redis/get-redis";
import { memoryRateLimit } from "@/server/rate-limit/memory";
import { generateOtpCode } from "./token";
import { t } from "@/lib/i18n";
import type { ShopLocale } from "@/i18n/config";
import { sendOtpFromTemplate } from "@/server/sms/send-otp";
import { formatQuantity } from "@/lib/i18n/format";

const OTP_TTL_SEC = 300;
const OTP_MAX_ATTEMPTS = 5;
const RATE_WINDOW_SEC = 300;
const RATE_MAX_REQUESTS = 5;

function rateLimitKey(phone: string, purpose: OtpPurpose): string {
  return `otp:rl:${purpose}:${phone}`;
}

export async function requestCustomerOtp(
  phone: string,
  ip: string | null,
  requestLocale: ShopLocale,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const rk = rateLimitKey(phone, OtpPurpose.LOGIN);
  if (hasRedis()) {
    const redis = getRedis();
    const count = await redis.incr(rk);
    if (count === 1) {
      await redis.expire(rk, RATE_WINDOW_SEC);
    }
    if (count > RATE_MAX_REQUESTS) {
      return { ok: false, error: t("auth.customer.rateLimit") };
    }
  } else {
    const rl = memoryRateLimit(rk, RATE_MAX_REQUESTS, RATE_WINDOW_SEC * 1000);
    if (!rl.allowed) {
      return { ok: false, error: t("auth.customer.rateLimit") };
    }
  }

  const code =
    process.env.E2E_OTP_ENABLED === "1" && process.env.E2E_OTP_CODE
      ? process.env.E2E_OTP_CODE
      : generateOtpCode();
  const codeHash = await argon2.hash(code, { type: argon2.argon2id });
  const expiresAt = new Date(Date.now() + OTP_TTL_SEC * 1000);

  await prisma.otpChallenge.create({
    data: {
      phone,
      purpose: OtpPurpose.LOGIN,
      codeHash,
      expiresAt,
      ip,
    },
  });

  const displayCode = /^\d+$/.test(code) ? formatQuantity(Number(code), requestLocale) : code;
  const sent = await sendOtpFromTemplate(phone, displayCode, requestLocale);
  if (!sent.ok) {
    return { ok: false, error: sent.error || t("auth.customer.smsFailed") };
  }
  return { ok: true };
}

export async function verifyCustomerOtp(
  phone: string,
  code: string,
): Promise<
  | { ok: true; customerId: string }
  | { ok: false; error: string }
> {
  const challenge = await prisma.otpChallenge.findFirst({
    where: {
      phone,
      purpose: OtpPurpose.LOGIN,
      consumedAt: null,
    },
    orderBy: { createdAt: "desc" },
  });
  if (!challenge) {
    return { ok: false, error: t("auth.customer.otpMissing") };
  }
  if (challenge.expiresAt < new Date()) {
    return { ok: false, error: t("auth.customer.otpExpired") };
  }
  if (challenge.attempts >= OTP_MAX_ATTEMPTS) {
    return { ok: false, error: t("auth.customer.otpTooManyAttempts") };
  }

  const match = await argon2.verify(challenge.codeHash, code);
  await prisma.otpChallenge.update({
    where: { id: challenge.id },
    data: { attempts: { increment: 1 } },
  });
  if (!match) {
    return { ok: false, error: t("auth.customer.otpWrong") };
  }

  await prisma.otpChallenge.update({
    where: { id: challenge.id },
    data: { consumedAt: new Date() },
  });

  let customer = await prisma.customer.findUnique({ where: { phone } });
  if (!customer) {
    customer = await prisma.customer.create({ data: { phone } });
  }

  return { ok: true, customerId: customer.id };
}
