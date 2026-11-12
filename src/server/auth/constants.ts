export const CUSTOMER_SESSION_COOKIE = "fs_customer_session";
export const STAFF_SESSION_COOKIE = "fs_staff_session";
export const SESSION_DAYS = 30;

/** Production session cookies use Secure unless APP_URL is http:// or COOKIE_SECURE=0. */
export function isSessionCookieSecure(): boolean {
  if (process.env.NODE_ENV !== "production") {
    return false;
  }
  if (process.env.COOKIE_SECURE === "0") {
    return false;
  }
  if (process.env.COOKIE_SECURE === "1") {
    return true;
  }
  const appUrl = process.env.APP_URL?.trim() ?? "";
  if (appUrl.startsWith("http://")) {
    return false;
  }
  if (appUrl.startsWith("https://")) {
    return true;
  }
  return false;
}
