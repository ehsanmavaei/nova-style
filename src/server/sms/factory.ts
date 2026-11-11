import type { SmsProvider } from "./types";
import { devLogSms } from "./dev-log";

export function getSmsProvider(): SmsProvider {
  const p = process.env.SMS_PROVIDER ?? "dev";
  switch (p) {
    case "dev":
      return devLogSms;
    default:
      return devLogSms;
  }
}
