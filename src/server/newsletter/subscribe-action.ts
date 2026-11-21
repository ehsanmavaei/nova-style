"use server";

import { headers } from "next/headers";
import { memoryRateLimit } from "@/server/rate-limit/memory";
import { subscribeNewsletter } from "@/server/newsletter/subscribe";
import { redirectStorefront } from "@/lib/i18n/server-redirect";

export async function subscribeNewsletterAction(formData: FormData) {
  const phone = String(formData.get("phone") ?? "").trim();
  const hdrs = await headers();
  const ip = hdrs.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "127.0.0.1";
  const rl = memoryRateLimit(`newsletter-action:${ip}`, 8, 60_000);
  if (!rl.allowed) {
    await redirectStorefront("/?newsletter=rate");
  }
  try {
    await subscribeNewsletter(phone);
    await redirectStorefront("/?newsletter=ok");
  } catch {
    await redirectStorefront("/?newsletter=invalid");
  }
}