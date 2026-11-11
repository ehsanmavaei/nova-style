import type { SmsProvider } from "./types";

export const devLogSms: SmsProvider = {
  async sendOtp(phone, code) {
    console.info(`[dev SMS] OTP to ${phone}: ${code}`);
    return { ok: true };
  },
  async sendText(phone, body) {
    console.info(`[dev SMS] text to ${phone}: ${body}`);
    return { ok: true };
  },
};
