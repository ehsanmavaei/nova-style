export type SmsSendResult = { ok: true } | { ok: false; error: string };

export interface SmsProvider {
  sendOtp(phone: string, code: string): Promise<SmsSendResult>;
  sendText(phone: string, body: string): Promise<SmsSendResult>;
}
