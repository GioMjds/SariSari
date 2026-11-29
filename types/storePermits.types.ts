export interface StorePermit {
  id: string;
  name: string;
  permitNumber: string | null;
  /** YYYY-MM-DD, or null when the permit does not expire. */
  expiresOn: string | null;
  remindDaysBefore: number;
  /** Canonical receipts/<file> path, or null. */
  photoPath: string | null;
  createdAt: string;
}

export interface StorePermitInput {
  name: string;
  permitNumber?: string | null;
  expiresOn?: string | null;
  remindDaysBefore?: number;
  photoPath?: string | null;
}

export type PermitStatus = 'no_expiry' | 'ok' | 'expiring' | 'expired';
