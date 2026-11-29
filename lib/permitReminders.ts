import type { StorePermit } from '@/types/storePermits.types';

export const PERMIT_REMINDER_TYPE = 'permit_expiry';
export const PERMIT_CHANNEL = 'permit-channel';

/** Local hour of day the reminder fires. */
const REMINDER_HOUR = 9;

export type PermitReminder = {
  identifier: string;
  date: Date;
  name: string;
  expiresOn: string;
};

/**
 * One reminder per permit with an expiry date, at 9:00 local time,
 * `remindDaysBefore` days before it expires. Reminders already in the past are skipped.
 */
export function buildPermitReminders(
  permits: StorePermit[],
  now: Date = new Date(),
): PermitReminder[] {
  const out: PermitReminder[] = [];
  for (const p of permits) {
    if (!p.expiresOn) continue;
    const [y, m, d] = p.expiresOn.split('-').map(Number) as [
      number,
      number,
      number,
    ];
    const date = new Date(y, m - 1, d - p.remindDaysBefore, REMINDER_HOUR, 0, 0);
    if (date.getTime() <= now.getTime()) continue;
    out.push({
      identifier: `permit-${p.id}`,
      date,
      name: p.name,
      expiresOn: p.expiresOn,
    });
  }
  return out;
}
