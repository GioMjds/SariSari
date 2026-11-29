import { buildPermitReminders } from '@/lib/permitReminders';
import type { StorePermit } from '@/types/storePermits.types';

const permit = (over: Partial<StorePermit>): StorePermit => ({
  id: 'p1',
  name: 'Mayor Permit',
  permitNumber: null,
  expiresOn: '2027-01-20',
  remindDaysBefore: 30,
  photoPath: null,
  createdAt: '2026-11-29 08:00:00',
  ...over,
});

const now = new Date(2026, 10, 29, 12, 0, 0);

describe('buildPermitReminders', () => {
  it('fires at 9:00 local, remind days before expiry, across a year boundary', () => {
    const [r] = buildPermitReminders([permit({ expiresOn: '2027-01-05', remindDaysBefore: 10 })], now);
    expect(r!.date).toEqual(new Date(2026, 11, 26, 9, 0, 0));
    expect(r!.identifier).toBe('permit-p1');
  });

  it('skips permits with no expiry', () => {
    expect(buildPermitReminders([permit({ expiresOn: null })], now)).toEqual([]);
  });

  it('skips a reminder time that already passed', () => {
    expect(buildPermitReminders([permit({ expiresOn: '2026-12-10', remindDaysBefore: 30 })], now)).toEqual([]);
  });

  it('keeps a same-day reminder that is still ahead and drops one already past', () => {
    const early = new Date(2026, 10, 29, 8, 0, 0);
    const late = new Date(2026, 10, 29, 10, 0, 0);
    const p = permit({ expiresOn: '2026-11-29', remindDaysBefore: 0 });
    expect(buildPermitReminders([p], early)).toHaveLength(1);
    expect(buildPermitReminders([p], late)).toHaveLength(0);
  });
});
