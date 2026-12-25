import { appBaseUrl } from "@/lib/seo/app-url";

function firstHeaderValue(value: string | null): string | null {
  if (!value) return null;
  const first = value.split(",")[0]?.trim();
  return first || null;
}

function isInternalBindHost(host: string): boolean {
  const normalized = host.trim().toLowerCase();
  return (
    normalized === "0.0.0.0" ||
    normalized.startsWith("0.0.0.0:") ||
    normalized === "[::]" ||
    normalized.startsWith("[::]:")
  );
}

/** Public origin for redirects behind nginx. Next standalone may expose the bind address in req.url. */
export function publicRequestOrigin(req: Request): string {
  const forwardedHost = firstHeaderValue(req.headers.get("x-forwarded-host"));
  const host = forwardedHost || firstHeaderValue(req.headers.get("host"));
  const forwardedProto = firstHeaderValue(req.headers.get("x-forwarded-proto"));

  if (host && !isInternalBindHost(host)) {
    const proto =
      forwardedProto ||
      (process.env.NODE_ENV === "production" ? "https" : new URL(req.url).protocol.replace(":", ""));
    return `${proto}://${host}`;
  }

  return appBaseUrl();
}
