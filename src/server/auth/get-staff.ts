import { SessionSubject } from "@prisma/client";
import { prisma } from "@/server/db/prisma";
import { getStaffSessionToken } from "./session-cookie";
import { findValidSession } from "./session";

export async function getCurrentStaff() {
  const token = await getStaffSessionToken();
  if (!token) {
    return null;
  }
  const session = await findValidSession(token);
  if (!session || session.subjectType !== SessionSubject.STAFF) {
    return null;
  }
  return prisma.staffUser.findUnique({
    where: { id: session.subjectId },
  });
}
