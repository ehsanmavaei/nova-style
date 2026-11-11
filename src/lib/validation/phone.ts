/** Iranian mobile: 11 digits starting with 09 */
export const IR_MOBILE_REGEX = /^09\d{9}$/;

export function normalizeIrMobile(input: string): string {
  return input.replace(/\s+/g, "").trim();
}

export function isValidIrMobile(input: string): boolean {
  return IR_MOBILE_REGEX.test(normalizeIrMobile(input));
}
