import { MONTHS, shiftMonth } from '@/lib/calendar';

export const EXPORT_PRESET_MONTHS = [3, 6, 12] as const;
export const DEFAULT_EXPORT_MONTHS = 6;
export const MAX_EXPORT_MONTHS = 36;

/** Months are 'YYYY-MM' keys, so plain string comparison orders them. */
export type MonthKey = string;

export interface MonthRange {
  start: MonthKey;
  end: MonthKey;
}

export interface MonthlySales {
  month: MonthKey;
  total: number;
  count: number;
}

const pad = (n: number) => String(n).padStart(2, '0');
const toKey = (y: number, m0: number): MonthKey => `${y}-${pad(m0 + 1)}`;
const parseKey = (k: MonthKey) => {
  const [y, m] = k.split('-').map(Number) as [number, number];
  return { y, m0: m - 1 };
};
const monthIndex = (k: MonthKey) => {
  const { y, m0 } = parseKey(k);
  return y * 12 + m0;
};

export const currentMonthKey = (now: Date = new Date()): MonthKey =>
  toKey(now.getFullYear(), now.getMonth());

export function shiftMonthKey(k: MonthKey, delta: number): MonthKey {
  const { y, m0 } = parseKey(k);
  const s = shiftMonth(y, m0, delta);
  return toKey(s.y, s.m0);
}

/** The last `count` months, ending with the current (possibly partial) month. */
export function lastMonthsRange(
  count: number,
  now: Date = new Date(),
): MonthRange {
  const end = currentMonthKey(now);
  return { start: shiftMonthKey(end, -(count - 1)), end };
}

export const monthCount = (r: MonthRange) =>
  monthIndex(r.end) - monthIndex(r.start) + 1;

/** Moves one edge of a custom range by whole months; keeps start <= end <= this month and the span capped. */
export function stepRange(
  range: MonthRange,
  edge: 'start' | 'end',
  delta: number,
  now: Date = new Date(),
): MonthRange {
  const cur = currentMonthKey(now);
  let { start, end } = range;
  if (edge === 'start') {
    start = shiftMonthKey(start, delta);
    if (start > cur) start = cur;
    if (start > end) end = start;
    if (monthCount({ start, end }) > MAX_EXPORT_MONTHS) {
      end = shiftMonthKey(start, MAX_EXPORT_MONTHS - 1);
    }
  } else {
    end = shiftMonthKey(end, delta);
    if (end > cur) end = cur;
    if (end < start) start = end;
    if (monthCount({ start, end }) > MAX_EXPORT_MONTHS) {
      start = shiftMonthKey(end, -(MAX_EXPORT_MONTHS - 1));
    }
  }
  return { start, end };
}

/** Local first instant of the start month to the last instant of the end month. */
export function rangeBounds(range: MonthRange): { from: Date; to: Date } {
  const s = parseKey(range.start);
  const e = parseKey(range.end);
  return {
    from: new Date(s.y, s.m0, 1),
    to: new Date(e.y, e.m0 + 1, 0, 23, 59, 59, 999),
  };
}

/** One row per month in the range, with zeros where nothing was sold. */
export function fillMonths(
  rows: MonthlySales[],
  range: MonthRange,
): MonthlySales[] {
  const byMonth = new Map(rows.map((r) => [r.month, r]));
  return Array.from({ length: monthCount(range) }, (_, i) => {
    const month = shiftMonthKey(range.start, i);
    return byMonth.get(month) ?? { month, total: 0, count: 0 };
  });
}

export function monthLabel(k: MonthKey): string {
  const { y, m0 } = parseKey(k);
  return `${MONTHS[m0]} ${y}`;
}
