export function availableToSell(onHand: number, reserved: number): number {
  return Math.max(0, onHand - reserved);
}

export function isLowStock(available: number, threshold: number): boolean {
  if (threshold <= 0) {
    return false;
  }
  return available <= threshold;
}

export function canIncreaseReserved(
  onHand: number,
  reserved: number,
  addQty: number,
  allowBackorder: boolean,
): boolean {
  const newReserved = reserved + addQty;
  if (allowBackorder) {
    return true;
  }
  return newReserved <= onHand;
}

export function canFulfillWithoutBackorder(
  onHand: number,
  reserved: number,
  quantity: number,
  allowBackorder: boolean,
): boolean {
  if (allowBackorder) {
    return true;
  }
  return availableToSell(onHand, reserved) >= quantity;
}
