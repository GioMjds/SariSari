/** Split a typed amount into what the ledger records and the change to hand back. */
export function capPayment(typed: number, owed: number) {
  const recorded = Math.max(0, Math.min(typed, owed));
  // Round to centavos so float drift never shows as change.
  const change = Math.round(Math.max(0, typed - recorded) * 100) / 100;
  return { recorded, change };
}

/** Amounts the success screen shows, taken before the saved payment refetches the balance. */
export function paymentReceipt(typed: number, owed: number, outstanding: number) {
  const { recorded, change } = capPayment(typed, owed);
  const remaining = Math.round(Math.max(0, outstanding - recorded) * 100) / 100;
  // Quick Settle can pay one item while others stay open, so only a zero total counts as cleared.
  return { recorded, change, remaining, cleared: remaining === 0 };
}
