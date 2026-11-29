import * as Crypto from 'expo-crypto';
import { db } from '../configs/sqlite';
import { isCanonicalReceiptPath } from '../lib/receipt-storage';
import type {
  PermitStatus,
  StorePermit,
  StorePermitInput,
} from '../types/storePermits.types';
import { getCurrentLocalTimestamp } from '../utils/timezone';

export const DEFAULT_REMIND_DAYS = 30;

const DAY_MS = 86_400_000;
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

const isValidIsoDate = (s: string): boolean =>
  ISO_DATE.test(s) && !Number.isNaN(Date.parse(`${s}T00:00:00Z`));

/** Whole days from `today` to `expiresOn`, both YYYY-MM-DD. Negative when past. */
const daysUntil = (expiresOn: string, today: string): number =>
  Math.round(
    (Date.parse(`${expiresOn}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) /
      DAY_MS,
  );

export const permitStatus = (
  expiresOn: string | null,
  remindDaysBefore: number,
  today: string,
): PermitStatus => {
  if (!expiresOn) return 'no_expiry';
  const days = daysUntil(expiresOn, today);
  if (days < 0) return 'expired';
  return days <= remindDaysBefore ? 'expiring' : 'ok';
};

export interface PermitGroups {
  /** Expired first, then expiring, each keeping the incoming soonest-first order. */
  attention: StorePermit[];
  ok: StorePermit[];
  noExpiry: StorePermit[];
  expiredCount: number;
}

/** Splits a soonest-first permit list into the sections the Permits screen shows. */
export function groupPermits(
  permits: StorePermit[],
  today: string,
): PermitGroups {
  const expired: StorePermit[] = [];
  const expiring: StorePermit[] = [];
  const ok: StorePermit[] = [];
  const noExpiry: StorePermit[] = [];
  for (const p of permits) {
    const s = permitStatus(p.expiresOn, p.remindDaysBefore, today);
    if (s === 'expired') expired.push(p);
    else if (s === 'expiring') expiring.push(p);
    else if (s === 'ok') ok.push(p);
    else noExpiry.push(p);
  }
  return {
    attention: [...expired, ...expiring],
    ok,
    noExpiry,
    expiredCount: expired.length,
  };
}

const clean = (input: StorePermitInput) => {
  const name = input.name.trim();
  if (!name) throw new Error('Permit name is required');

  const expiresOn = input.expiresOn?.trim() || null;
  if (expiresOn && !isValidIsoDate(expiresOn)) {
    throw new Error('Expiry date must be YYYY-MM-DD');
  }

  const remind = input.remindDaysBefore ?? DEFAULT_REMIND_DAYS;
  if (!Number.isInteger(remind) || remind < 0) {
    throw new Error('Reminder days must be a whole number, 0 or more');
  }

  const photoPath = input.photoPath ?? null;
  if (photoPath && !isCanonicalReceiptPath(photoPath)) {
    throw new Error('Invalid photo path');
  }

  return {
    name,
    permitNumber: input.permitNumber?.trim() || null,
    expiresOn,
    remind,
    photoPath,
  };
};

type PermitRow = {
  id: string;
  name: string;
  permit_number: string | null;
  expires_on: string | null;
  remind_days_before: number;
  photo_path: string | null;
  created_at: string;
};

const toPermit = (r: PermitRow): StorePermit => ({
  id: r.id,
  name: r.name,
  permitNumber: r.permit_number,
  expiresOn: r.expires_on,
  remindDaysBefore: r.remind_days_before,
  photoPath: r.photo_path,
  createdAt: r.created_at,
});

/** Active permits, soonest expiry first; permits with no expiry go last. */
export const listPermits = async (): Promise<StorePermit[]> => {
  const rows = await db.getAllAsync<PermitRow>(
    `SELECT id, name, permit_number, expires_on, remind_days_before, photo_path, created_at
     FROM store_permits
     WHERE archived_at IS NULL
     ORDER BY expires_on IS NULL, expires_on ASC, name ASC`,
  );
  return rows.map(toPermit);
};

export const createPermit = async (input: StorePermitInput): Promise<string> => {
  const p = clean(input);
  const id = Crypto.randomUUID();
  await db.runAsync(
    `INSERT INTO store_permits
       (id, name, permit_number, expires_on, remind_days_before, photo_path, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [id, p.name, p.permitNumber, p.expiresOn, p.remind, p.photoPath, getCurrentLocalTimestamp()],
  );
  return id;
};

export const updatePermit = async (
  id: string,
  input: StorePermitInput,
): Promise<void> => {
  const p = clean(input);
  const result = await db.runAsync(
    `UPDATE store_permits
     SET name = ?, permit_number = ?, expires_on = ?, remind_days_before = ?, photo_path = ?
     WHERE id = ? AND archived_at IS NULL`,
    [p.name, p.permitNumber, p.expiresOn, p.remind, p.photoPath, id],
  );
  if (result.changes === 0) throw new Error('Permit not found');
};

export const archivePermit = async (id: string): Promise<void> => {
  await db.runAsync(
    'UPDATE store_permits SET archived_at = ? WHERE id = ? AND archived_at IS NULL',
    [getCurrentLocalTimestamp(), id],
  );
};
