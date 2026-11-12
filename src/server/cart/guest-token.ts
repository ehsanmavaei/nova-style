import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { GUEST_CART_COOKIE } from "./constants";
import { isSessionCookieSecure } from "@/server/auth/constants";

export function hashGuestToken(raw: string): string {
  return createHash("sha256").update(raw).digest("hex");
}

export function newGuestToken(): string {
  return randomBytes(24).toString("base64url");
}

export async function getGuestCartTokenFromCookie(): Promise<string | null> {
  const jar = await cookies();
  return jar.get(GUEST_CART_COOKIE)?.value ?? null;
}

export async function ensureGuestCartCookie(rawToken: string): Promise<void> {
  const jar = await cookies();
  jar.set(GUEST_CART_COOKIE, rawToken, {
    httpOnly: true,
    sameSite: "lax",
    secure: isSessionCookieSecure(),
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
}
