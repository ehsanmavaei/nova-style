import { bootstrapRequestI18nFromRequest } from "@/lib/i18n/request-store";

export type StorefrontRouteContext = {
  params: Promise<Record<string, string>>;
};

/** Next.js also passes `{ params: Promise<{ id: string }> }` etc. — keep this loose at the boundary. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type HandlerWithCtx = (req: Request, ctx: any) => Promise<Response> | Response;

type HandlerNoCtx = (req: Request) => Promise<Response> | Response;

function isContextHandler(fn: HandlerWithCtx | HandlerNoCtx): fn is HandlerWithCtx {
  return fn.length >= 2;
}

/**
 * Wraps a storefront Route Handler so locale + messages are loaded before `t()` or Zod message factories.
 * Use for all customer-facing `/api/*` routes (not `/api/admin/*`).
 */
export function storefrontRoute(handler: HandlerNoCtx): (req: Request) => Promise<Response>;
export function storefrontRoute(handler: HandlerWithCtx): (req: Request, ctx: StorefrontRouteContext) => Promise<Response>;
export function storefrontRoute(handler: HandlerWithCtx | HandlerNoCtx) {
  return async (req: Request, ctx?: StorefrontRouteContext): Promise<Response> => {
    await bootstrapRequestI18nFromRequest(req);
    if (ctx && isContextHandler(handler)) {
      return handler(req, ctx);
    }
    return (handler as HandlerNoCtx)(req);
  };
}