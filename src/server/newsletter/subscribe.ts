import { prisma } from "@/server/db/prisma";
import { IR_MOBILE_REGEX, normalizeIrMobile } from "@/lib/validation/phone";

export async function subscribeNewsletter(phone: string) {
  const normalized = normalizeIrMobile(phone);
  if (!IR_MOBILE_REGEX.test(normalized)) throw new Error("invalid_phone");
  const row = await prisma.newsletterSubscriber.upsert({
    where: { phone: normalized },
    create: { phone: normalized },
    update: { unsubscribedAt: null },
  });
  return { id: row.id, phone: row.phone };
}
