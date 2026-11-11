import { createHash, randomBytes } from "node:crypto";

const hex = (bytes: Buffer) => bytes.toString("hex");

export function generateSessionToken(): string {
  return hex(randomBytes(32));
}

export function hashSessionToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export function generateOtpCode(): string {
  const n = randomIntInclusive(0, 999_999);
  return String(n).padStart(6, "0");
}

function randomIntInclusive(min: number, max: number): number {
  const range = max - min + 1;
  const buf = randomBytes(4);
  const value = buf.readUInt32BE(0);
  return min + (value % range);
}
