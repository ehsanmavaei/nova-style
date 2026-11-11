"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { memoryRateLimit } from "@/server/rate-limit/memory";
import { subscribeNewsletter } from "@/server/newsletter/subscribe";

export async function subscribeNewsletterAction(formData: FormData) {
  const phone = String(formData.get("phone") ?? "").trim();
  const hdrs = await headers();
  const ip = hdrs.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "127.0.0.1";
  const rl = memoryRateLimit(`newsletter-action:${ip}`, 8, 60_000);
  if (!rl.allowed) {
    redirect(`/?newsletter=rate`);
  }
  try {
    await subscribeNewsletter(phone);
    redirect(`/?newsletter=ok`);
  } catch {
    redirect(`/?newsletter=invalid`);
  }
}
