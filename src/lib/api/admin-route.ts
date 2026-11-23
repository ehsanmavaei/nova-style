import { bootstrapAdminRequestI18nFromRequest } from "@/lib/i18n/request-store";

export type AdminRouteContext = {
  params: Promise<Record<string, string>>;
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type HandlerWithCtx = (req: Request, ctx: any) => Promise<Response> | Response;

type HandlerNoCtx = (req: Request) => Promise<Response> | Response;

type HandlerNoReq = () => Promise<Response> | Response;

function isContextHandler(fn: HandlerWithCtx | HandlerNoCtx | HandlerNoReq): fn is HandlerWithCtx {
  return fn.length >= 2;
}

function isNoReqHandler(fn: HandlerWithCtx | HandlerNoCtx | HandlerNoReq): fn is HandlerNoReq {
  return fn.length === 0;
}

/**
 * Wraps an admin Route Handler so locale + messages use admin resolution
 * (cookie → staff preference → store default), never customer storefront prefs.
 */
export function adminRoute(handler: HandlerNoReq): () => Promise<Response>;
export function adminRoute(handler: HandlerNoCtx): (req: Request) => Promise<Response>;
export function adminRoute(
  handler: HandlerWithCtx,
): (req: Request, ctx: AdminRouteContext) => Promise<Response>;
export function adminRoute(handler: HandlerWithCtx | HandlerNoCtx | HandlerNoReq) {
  return async (req?: Request, ctx?: AdminRouteContext): Promise<Response> => {
    const request = req ?? new Request("http://localhost");
    await bootstrapAdminRequestI18nFromRequest(request);
    if (isNoReqHandler(handler)) {
      return handler();
    }
    if (ctx && isContextHandler(handler)) {
      return handler(request, ctx);
    }
    return (handler as HandlerNoCtx)(request);
  };
}