import type { Pesos } from '@/lib/money';

export type DigitalWalletType =
  | 'gcash'
  | 'maya'
  | 'telco_load'
  | 'bank'
  | 'other';

export type DigitalTransactionType =
  | 'cash_in'
  | 'cash_out'
  | 'eload'
  | 'replenish'
  | 'adjustment';

export interface DigitalWallet {
  id: number;
  name: string;
  walletType: DigitalWalletType;
  /** Provider key from lib/walletProviders (gcash, bdo, smart...); null for older wallets. */
  provider: string | null;
  currentBalance: Pesos;
  isActive: boolean;
  createdAt: string;
}

export interface NewDigitalWallet {
  name: string;
  walletType: DigitalWalletType;
  provider?: string | null;
  openingBalance: Pesos;
}

export interface UpdateDigitalWallet {
  name?: string;
  isActive?: boolean;
}

export interface DigitalTransaction {
  id: number;
  walletId: number;
  walletName: string;
  walletProvider: string | null;
  /** E-load only: the customer's mobile network key from lib/eload-networks. */
  network: string | null;
  transactionType: DigitalTransactionType;
  principalAmount: Pesos;
  serviceFee: Pesos;
  walletDelta: number;
  cashDrawerDelta: number;
  referenceNumber: string | null;
  customerPhone: string | null;
  /** Relative path under receipts/ of the transaction screenshot. */
  proofPath: string | null;
  note: string | null;
  createdAt: string;
  voidedAt: string | null;
}

export interface NewDigitalTransaction {
  walletId: number;
  transactionType: DigitalTransactionType;
  principalAmount: Pesos;
  serviceFee?: Pesos;
  /** Replenish only: true when the money came out of the cash drawer. */
  fundedFromDrawer?: boolean;
  /** Adjustment only: signed correction applied to the wallet balance. */
  adjustmentDelta?: number;
  referenceNumber?: string | null;
  customerPhone?: string | null;
  /** Local image URI of the screenshot; copied into receipts/ on save. */
  proofUri?: string | null;
  network?: string | null;
  note?: string | null;
}

export interface DigitalServicesSummary {
  serviceIncome: Pesos;
  transactionCount: number;
  cashDrawerNet: number;
  byType: Record<DigitalTransactionType, { count: number; fees: Pesos }>;
}

export interface CashMovement {
  source:
    | 'cash_sale'
    | 'utang_payment'
    | 'expense'
    | 'owner_drawing'
    | 'e_service'
    | 'supplier_payment';
  sourceId: string;
  businessDate: string;
  amountDelta: number;
  label: string;
}
