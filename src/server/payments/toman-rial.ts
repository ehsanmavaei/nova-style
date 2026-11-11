export function tomanToRial(toman: number): number {
  if (!Number.isInteger(toman) || toman < 0) {
    throw new Error("invalid_toman");
  }
  return toman * 10;
}

export function rialToToman(rial: number): number {
  if (!Number.isInteger(rial) || rial < 0) {
    throw new Error("invalid_rial");
  }
  if (rial % 10 !== 0) {
    throw new Error("rial_not_multiple_of_10");
  }
  return rial / 10;
}
