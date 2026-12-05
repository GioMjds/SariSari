import { buildVisitReminders } from '@/lib/visitReminders';

const TUE = 1 << 2;
const FRI = 1 << 5;

// Wednesday 2 Dec 2026, 10:00 local.
const WED_MORNING = new Date(2026, 11, 2, 10);

const sup = (id: string, visitDays: number | null) => ({ id, name: `Supplier ${id}`, visitDays });

describe('buildVisitReminders', () => {
  it('sanity: fixture date is a Wednesday', () => {
    expect(WED_MORNING.getDay()).toBe(3);
  });

  it('fires at 18:00 the day before each visit, nearest first', () => {
    const r = buildVisitReminders([sup('a', TUE | FRI)], WED_MORNING);
    // Next Fri is 4 Dec: reminder Thu 3 Dec 18:00. Next Tue is 8 Dec: reminder Mon 7 Dec 18:00.
    expect(r.slice(0, 2).map((x) => x.date)).toEqual([
      new Date(2026, 11, 3, 18),
      new Date(2026, 11, 7, 18),
    ]);
  });

  it('covers 14 days of visits', () => {
    // Tue and Fri over 14 days from Wed 2 Dec: Fri 4, Tue 8, Fri 11, Tue 15 -> 4 visits.
    expect(buildVisitReminders([sup('a', TUE | FRI)], WED_MORNING)).toHaveLength(4);
  });

  it('skips a reminder time that already passed today', () => {
    // Thursday visit: its reminder is Wed 18:00. At 19:00 it is gone, the next Thursday is kept.
    const evening = new Date(2026, 11, 2, 19);
    const r = buildVisitReminders([sup('a', 1 << 4)], evening);
    expect(r[0]?.date).toEqual(new Date(2026, 11, 9, 18));
  });

  it('keeps a reminder later today when the visit is tomorrow', () => {
    const r = buildVisitReminders([sup('a', 1 << 4)], WED_MORNING);
    expect(r[0]?.date).toEqual(new Date(2026, 11, 2, 18));
  });

  it('skips suppliers without visit days and gives unique identifiers', () => {
    const r = buildVisitReminders([sup('a', null), sup('b', 0), sup('c', TUE), sup('d', TUE)], WED_MORNING);
    expect(r.every((x) => x.supplierId === 'c' || x.supplierId === 'd')).toBe(true);
    expect(new Set(r.map((x) => x.identifier)).size).toBe(r.length);
  });

  it('keeps at most 40 reminders', () => {
    const many = Array.from({ length: 20 }, (_, i) => sup(`s${i}`, 0x7f));
    expect(buildVisitReminders(many, WED_MORNING)).toHaveLength(40);
  });
});
