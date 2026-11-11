import { cookies } from "next/headers";
import {
  CUSTOMER_SESSION_COOKIE,
  STAFF_SESSION_COOKIE,
  SESSION_DAYS,
} from "./constants";

export async function getCustomerSessionToken(): Promise<string | null> {
  const jar = await cookies();
  return jar.get(CUSTOMER_SESSION_COOKIE)?.value ?? null;
}

export async function getStaffSessionToken(): Promise<string | null> {
  const jar = await cookies();
  return jar.get(STAFF_SESSION_COOKIE)?.value ?? null;
}

export async function setCustomerSessionCookie(token: string): Promise<void> {
  const jar = await cookies();
  jar.set(CUSTOMER_SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_DAYS * 24 * 60 * 60,
  });
}

export async function setStaffSessionCookie(token: string): Promise<void> {
  const jar = await cookies();
  jar.set(STAFF_SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_DAYS * 24 * 60 * 60,
  });
}

export async function clearCustomerSessionCookie(): Promise<void> {
  const jar = await cookies();
  jar.delete(CUSTOMER_SESSION_COOKIE);
}

export async function clearStaffSessionCookie(): Promise<void> {
  const jar = await cookies();
  jar.delete(STAFF_SESSION_COOKIE);
}
