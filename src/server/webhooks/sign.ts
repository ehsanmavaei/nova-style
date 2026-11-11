import { createHmac } from "node:crypto";
import { decryptWebhookSecret } from "./encrypt-secret";

export function signWebhookPayload(secretCiphertext: string, body: string): string {
  const secret = decryptWebhookSecret(secretCiphertext);
  return createHmac("sha256", secret).update(body).digest("hex");
}

export function verifyWebhookSignature(
  secretCiphertext: string,
  body: string,
  signatureHex: string,
): boolean {
  const expected = signWebhookPayload(secretCiphertext, body);
  return expected === signatureHex;
}
