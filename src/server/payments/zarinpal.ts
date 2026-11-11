import { tomanToRial } from "./toman-rial";

let httpFetch: typeof fetch = (...args) => fetch(...args);

export function setZarinpalHttpFetch(fn: typeof fetch): void {
  httpFetch = fn;
}

export function resetZarinpalHttpFetch(): void {
  httpFetch = (...args) => fetch(...args);
}

export type ZarinpalRequestResult =
  | { ok: true; authority: string; paymentUrl: string }
  | { ok: false; message: string; code?: number };

export type ZarinpalVerifyResult =
  | { ok: true; refId: number; cardPan?: string }
  | { ok: false; message: string; code?: number };

function apiBase(testMode: boolean): string {
  return testMode ? "https://sandbox.zarinpal.com" : "https://api.zarinpal.com";
}

function payBase(testMode: boolean): string {
  return testMode ? "https://sandbox.zarinpal.com" : "https://www.zarinpal.com";
}

export async function zarinpalRequestPayment(input: {
  merchantId: string;
  amountToman: number;
  description: string;
  callbackUrl: string;
  mobile?: string;
  orderId?: string;
  testMode: boolean;
}): Promise<ZarinpalRequestResult> {
  const url = `${apiBase(input.testMode)}/pg/v4/payment/request.json`;
  const res = await httpFetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({
      merchant_id: input.merchantId,
      amount: tomanToRial(input.amountToman),
      description: input.description,
      callback_url: input.callbackUrl,
      metadata: {
        mobile: input.mobile,
        order_id: input.orderId,
      },
    }),
  });
  const json = (await res.json()) as {
    data?: { code: number; message: string; authority: string };
    errors?: { code: number; message: string }[];
  };
  const code = json.data?.code ?? json.errors?.[0]?.code;
  if (code !== 100 || !json.data?.authority) {
    return {
      ok: false,
      message: json.data?.message ?? json.errors?.[0]?.message ?? "zarinpal_request_failed",
      code,
    };
  }
  return {
    ok: true,
    authority: json.data.authority,
    paymentUrl: `${payBase(input.testMode)}/pg/StartPay/${json.data.authority}`,
  };
}

export async function zarinpalVerifyPayment(input: {
  merchantId: string;
  amountToman: number;
  authority: string;
  testMode: boolean;
}): Promise<ZarinpalVerifyResult> {
  const url = `${apiBase(input.testMode)}/pg/v4/payment/verify.json`;
  const res = await httpFetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({
      merchant_id: input.merchantId,
      amount: tomanToRial(input.amountToman),
      authority: input.authority,
    }),
  });
  const json = (await res.json()) as {
    data?: { code: number; message: string; ref_id: number; card_pan?: string };
    errors?: { code: number; message: string }[];
  };
  const code = json.data?.code;
  if (code !== 100 && code !== 101) {
    return {
      ok: false,
      message: json.data?.message ?? json.errors?.[0]?.message ?? "zarinpal_verify_failed",
      code,
    };
  }
  if (!json.data?.ref_id) {
    return { ok: false, message: "missing_ref_id" };
  }
  return { ok: true, refId: json.data.ref_id, cardPan: json.data.card_pan };
}
