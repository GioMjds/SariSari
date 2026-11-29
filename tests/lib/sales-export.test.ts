import {
  fillMonths,
  lastMonthsRange,
  monthCount,
  rangeBounds,
  stepRange,
  MAX_EXPORT_MONTHS,
} from '@/lib/salesExport';

const now = new Date(2026, 10, 29, 12, 0, 0);

describe('sales export month math', () => {
  it('last N months ends this month and crosses a year boundary', () => {
    expect(lastMonthsRange(6, now)).toEqual({ start: '2026-06', end: '2026-11' });
    expect(lastMonthsRange(12, now)).toEqual({ start: '2025-12', end: '2026-11' });
    expect(lastMonthsRange(3, new Date(2026, 0, 5))).toEqual({ start: '2025-11', end: '2026-01' });
  });

  it('bounds run from the first local instant to the last local instant', () => {
    const { from, to } = rangeBounds({ start: '2026-02', end: '2026-02' });
    expect(from).toEqual(new Date(2026, 1, 1, 0, 0, 0, 0));
    expect(to).toEqual(new Date(2026, 1, 28, 23, 59, 59, 999));
  });

  it('fills months with no sales as zero, in order', () => {
    const rows = fillMonths(
      [{ month: '2026-10', total: 500, count: 4 }],
      { start: '2026-09', end: '2026-11' },
    );
    expect(rows).toEqual([
      { month: '2026-09', total: 0, count: 0 },
      { month: '2026-10', total: 500, count: 4 },
      { month: '2026-11', total: 0, count: 0 },
    ]);
  });

  it('steps a custom range without passing this month or inverting', () => {
    const r = { start: '2026-09', end: '2026-11' };
    expect(stepRange(r, 'end', 1, now)).toEqual(r);
    expect(stepRange(r, 'start', 1, now)).toEqual({ start: '2026-10', end: '2026-11' });
    expect(stepRange({ start: '2026-11', end: '2026-11' }, 'end', -1, now)).toEqual({
      start: '2026-10',
      end: '2026-10',
    });
    expect(stepRange({ start: '2026-10', end: '2026-11' }, 'start', 5, now)).toEqual({
      start: '2026-11',
      end: '2026-11',
    });
  });

  it('caps the span', () => {
    const wide = stepRange(lastMonthsRange(MAX_EXPORT_MONTHS, now), 'start', -1, now);
    expect(monthCount(wide)).toBe(MAX_EXPORT_MONTHS);
    expect(wide.end).toBe('2026-10');
  });
});
