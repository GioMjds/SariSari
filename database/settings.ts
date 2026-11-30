import { NEAR_EXPIRY_WINDOW_DAYS } from '@/constants/stocks';
import { db } from '@/configs/sqlite';
import { AppSettingKey, AppSettingRow } from '@/types';
import { loadOnboardingState } from '@/lib/onboardingStorage';

export class UnauthorizedError extends Error {
  constructor(message = 'Owner authorization required') {
    super(message);
    this.name = 'UnauthorizedError';
  }
}

export const initSettingsTable = async (): Promise<void> => {
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS app_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      updated_at INTEGER NOT NULL
    );
  `);
};


export const isOwnerAuthorized = async (): Promise<boolean> => {
  const state = await loadOnboardingState();
  if (!state) return true;
  return Boolean(state.completed && state.profile?.ownerName?.trim());
};

export const assertOwnerAuthorized = async (): Promise<void> => {
  const authorized = await isOwnerAuthorized();
  if (!authorized) {
    throw new UnauthorizedError();
  }
};

export const getAppSetting = async (
  key: AppSettingKey,
): Promise<string | null> => {
  if (key === 'void_window_hours') {
    await assertOwnerAuthorized();
  }
  const row = await db.getFirstAsync<Pick<AppSettingRow, 'value'>>(
    'SELECT value FROM app_settings WHERE key = ?',
    [key],
  );
  return row?.value ?? null;
};

export const setAppSetting = async (
  key: AppSettingKey,
  value: string,
): Promise<void> => {
  if (key === 'void_window_hours') {
    await assertOwnerAuthorized();
  }
  const now = Date.now();
  await db.runAsync(
    `INSERT INTO app_settings (key, value, updated_at)
      VALUES (?, ?, ?)
      ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
    [key, value, now],
  );
};

/**
 * Store-wide credit policy. `defaultLimit` (whole pesos) applies to a suki with
 * no limit of their own; null means no default. Blocking is on unless set to '0'.
 */
export const getCreditPolicy = async (): Promise<{
  defaultLimit: number | null;
  blockOverLimit: boolean;
}> => {
  const [limitRaw, blockRaw] = await Promise.all([
    getAppSetting('default_credit_limit'),
    getAppSetting('block_over_limit'),
  ]);
  const limit = Number.parseInt(limitRaw ?? '', 10);
  return {
    defaultLimit: Number.isFinite(limit) && limit > 0 ? limit : null,
    blockOverLimit: blockRaw !== '0',
  };
};

/** Store-wide near-expiry warning window in days; falls back to the default. */
export const getNearExpiryDays = async (): Promise<number> => {
  const raw = await getAppSetting('near_expiry_days');
  const n = Number.parseInt(raw ?? '', 10);
  return Number.isFinite(n) && n > 0 ? n : NEAR_EXPIRY_WINDOW_DAYS;
};
