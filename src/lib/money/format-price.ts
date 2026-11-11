const persianDigits = "۰۱۲۳۴۵۶۷۸۹";

export function toPersianDigits(input: string): string {
  return input.replace(/\d/g, (d) => persianDigits[Number(d)] ?? d);
}

/** Amount in toman, displayed with Persian digits and thousands separators. */
export function formatToman(amount: number): string {
  const abs = Math.abs(amount);
  const formatted = new Intl.NumberFormat("fa-IR").format(abs);
  return toPersianDigits(formatted);
}
