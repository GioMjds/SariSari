import type {
  DigitalTransactionType,
  NewDigitalTransaction,
} from '@/types/digitalServices.types';

/** Messages the database throws that screens translate; keep both sides on these. */
export const ERR_NO_FLOAT = 'Not enough float in this wallet';
export const ERR_VOID_BELOW_ZERO = 'Voiding would leave this wallet below zero';

export interface DigitalEffect {
  walletDelta: number;
  cashDrawerDelta: number;
  serviceFee: number;
  principalAmount: number;
}

const toWholePesos = (value: number | undefined): number =>
  Math.round(Number.isFinite(value) ? (value as number) : 0);

/**
 * Computes the wallet, drawer and income effect of one transaction.
 * Only the physical cash movement reaches the cash ledger (ADR-003).
 */
export function computeDigitalEffect(input: NewDigitalTransaction): DigitalEffect {
  const principal = toWholePesos(input.principalAmount);
  const fee = toWholePesos(input.serviceFee);

  if (input.transactionType === 'adjustment') {
    const delta = toWholePesos(input.adjustmentDelta);
    if (delta === 0) throw new Error('Adjustment cannot be zero');
    return {
      walletDelta: delta,
      cashDrawerDelta: 0,
      serviceFee: 0,
      principalAmount: Math.abs(delta),
    };
  }

  if (principal <= 0) throw new Error('Amount must be greater than zero');
  if (fee < 0) throw new Error('Service fee cannot be negative');

  switch (input.transactionType) {
    case 'cash_in':
      return {
        walletDelta: -principal,
        cashDrawerDelta: principal + fee,
        serviceFee: fee,
        principalAmount: principal,
      };
    case 'cash_out':
      return {
        walletDelta: principal,
        cashDrawerDelta: -principal + fee,
        serviceFee: fee,
        principalAmount: principal,
      };
    case 'eload':
      return {
        walletDelta: -principal,
        cashDrawerDelta: principal + fee,
        serviceFee: fee,
        principalAmount: principal,
      };
    case 'replenish':
      return {
        walletDelta: principal,
        cashDrawerDelta: input.fundedFromDrawer ? -principal : 0,
        serviceFee: 0,
        principalAmount: principal,
      };
  }
}

/** Dispute proof rules: cash-in/out need phone and screenshot, e-load needs phone. */
export function assertProofRequirements(input: NewDigitalTransaction): void {
  const type = input.transactionType;
  const needsPhone =
    type === 'cash_in' || type === 'cash_out' || type === 'eload';
  if (needsPhone && !input.customerPhone?.trim()) {
    throw new Error('Customer phone number is required');
  }
  if ((type === 'cash_in' || type === 'cash_out') && !input.proofUri) {
    throw new Error('A transaction screenshot is required');
  }
}

/**
 * Digits of a phone query without the 0 or 63 prefix, so 0917..., +63917... and
 * 917... all match the same stored numbers. Returns null when nothing is left.
 */
export function phoneSearchTail(query: string): string | null {
  let digits = query.replace(/\D/g, '');
  if (digits.startsWith('63') && digits.length > 2) digits = digits.slice(2);
  else if (digits.startsWith('0')) digits = digits.slice(1);
  return digits ? digits.slice(-10) : null;
}

/** Common GCash-style tier: PHP 10 per PHP 500 (or part of it), minimum 10. */
export function suggestServiceFee(
  type: DigitalTransactionType,
  principal: number,
): number {
  if (type !== 'cash_in' && type !== 'cash_out') return 0;
  if (!Number.isFinite(principal) || principal <= 0) return 0;
  return Math.ceil(Math.round(principal) / 500) * 10;
}

export function walletWouldGoNegative(
  currentBalance: number,
  walletDelta: number,
): boolean {
  return currentBalance + walletDelta < 0;
}
