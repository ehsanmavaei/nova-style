import { SessionSubject } from "@prisma/client";
import { bootstrapRequestI18n, getServerI18nContext } from "@/lib/i18n/request-store";
import { prisma } from "@/server/db/prisma";
import { getCustomerSessionToken } from "./session-cookie";
import { findValidSession } from "./session";

export async function getCurrentCustomer() {
  if (!getServerI18nContext()) {
    await bootstrapRequestI18n();
  }
  const token = await getCustomerSessionToken();
  if (!token) {
    return null;
  }
  const session = await findValidSession(token);
  if (!session || session.subjectType !== SessionSubject.CUSTOMER) {
    return null;
  }
  return prisma.customer.findUnique({
    where: { id: session.subjectId },
  });
}
