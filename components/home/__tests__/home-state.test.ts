import {
  buildAttentionItems,
  buildWeekSeries,
  percentChange,
  resolveStocktakeReminder,
  visitBuysFromPlan,
} from '../home-state';
import type { PalengkeRestockPlan } from '@/types/stock-intelligence.types';

const DAY_MS = 24 * 60 * 60 * 1000;

describe('buildWeekSeries', () => {
  const now = new Date(2026, 10, 27, 15, 0);

  it('fills missing days with zero and keeps oldest first', () => {
    const series = buildWeekSeries(
      [{ date: '2026-11-25', amount: 500 }],
      0,
      now,
    );
    expect(series.map((d) => d.date)).toEqual([
      '2026-11-21',
      '2026-11-22',
      '2026-11-23',
      '2026-11-24',
      '2026-11-25',
      '2026-11-26',
      '2026-11-27',
    ]);
    expect(series[4]?.amount).toBe(500);
    expect(series[5]?.amount).toBe(0);
  });

  it('uses the live total for today, not the report row', () => {
    const series = buildWeekSeries(
      [{ date: '2026-11-27', amount: 100 }],
      250,
      now,
    );
    expect(series[6]).toEqual({
      date: '2026-11-27',
      amount: 250,
      isToday: true,
    });
  });
});

describe('percentChange', () => {
  it('rounds to whole percent', () => {
    expect(percentChange(1120, 1000)).toBe(12);
    expect(percentChange(500, 1000)).toBe(-50);
  });

  it('returns null without a base day', () => {
    expect(percentChange(500, 0)).toBeNull();
  });
});

describe('resolveStocktakeReminder', () => {
  const now = 100 * DAY_MS;

  it('prefers an open count', () => {
    expect(resolveStocktakeReminder(true, now, now)).toEqual({
      status: 'inProgress',
    });
  });

  it('flags a store that never counted', () => {
    expect(resolveStocktakeReminder(false, null, now)).toEqual({
      status: 'never',
    });
  });

  it('stays quiet within 30 days and nudges after', () => {
    expect(resolveStocktakeReminder(false, now - 29 * DAY_MS, now)).toBeNull();
    expect(resolveStocktakeReminder(false, now - 30 * DAY_MS, now)).toEqual({
      status: 'stale',
      days: 30,
    });
  });
});

describe('buildAttentionItems', () => {
  const clear = {
    outOfStockCount: 0,
    lowStockCount: 0,
    overdueCount: 0,
    overdueAmount: 0,
    stocktake: null,
  };

  it('is empty when the store is in good shape', () => {
    expect(buildAttentionItems(clear)).toEqual([]);
  });

  it('orders empty shelves, low stock, overdue utang, then counting', () => {
    const items = buildAttentionItems({
      outOfStockCount: 2,
      lowStockCount: 5,
      overdueCount: 1,
      overdueAmount: 1200,
      stocktake: { status: 'never' },
    });
    expect(items.map((i) => i.kind)).toEqual([
      'outOfStock',
      'lowStock',
      'overdueUtang',
      'stocktake',
    ]);
    expect(items[2]).toMatchObject({
      count: 1,
      amount: 1200,
      destination: 'utang',
    });
  });

  it('flags overdue supplier debt as danger before due-soon debt', () => {
    const summary = { overdueCount: 1, overdueAmount: 900, dueSoonCount: 2, dueSoonAmount: 300 };
    const [item] = buildAttentionItems({ ...clear, supplierDue: summary });
    expect(item).toMatchObject({
      kind: 'supplierDue',
      tone: 'danger',
      count: 1,
      amount: 900,
      overdue: true,
      destination: 'supplierPayables',
    });

    const [soon] = buildAttentionItems({
      ...clear,
      supplierDue: { ...summary, overdueCount: 0, overdueAmount: 0 },
    });
    expect(soon).toMatchObject({ tone: 'warning', count: 2, amount: 300, overdue: false });

    expect(
      buildAttentionItems({
        ...clear,
        supplierDue: { overdueCount: 0, overdueAmount: 0, dueSoonCount: 0, dueSoonAmount: 0 },
      }),
    ).toEqual([]);
  });

  it('puts a supplier visit card after empty shelves and before low stock', () => {
    const items = buildAttentionItems({
      ...clear,
      outOfStockCount: 1,
      lowStockCount: 2,
      visitBuys: [{ supplierId: 's1', supplierName: 'Coke', count: 4, visitInDays: 0 }],
    });
    expect(items.map((i) => i.kind)).toEqual(['outOfStock', 'buyForVisit', 'lowStock']);
    expect(items[1]).toMatchObject({
      tone: 'danger',
      count: 4,
      supplierId: 's1',
      destination: 'palengkeSheet',
    });
  });
});

describe('visitBuysFromPlan', () => {
  const group = (id: string, nextVisitInDays: number | null, items = 1) => ({
    key: `supplier:${id}`,
    label: id,
    subtotal: 0,
    nextVisitInDays,
    items: Array.from({ length: items }, () => ({ supplierId: id })),
  });
  const plan = (groups: ReturnType<typeof group>[]) =>
    ({ groups }) as unknown as PalengkeRestockPlan;

  it('keeps visits within two days, nearest first, at most two cards', () => {
    const buys = visitBuysFromPlan(
      plan([group('a', 0), group('b', 1, 3), group('c', 2), group('d', 3), group('e', null)]),
    );
    expect(buys.map((b) => b.supplierId)).toEqual(['a', 'b']);
    expect(buys[1]).toMatchObject({ count: 3, visitInDays: 1 });
  });

  it('skips groups without a visit day or a supplier', () => {
    expect(visitBuysFromPlan(plan([group('a', null)]))).toEqual([]);
    expect(
      visitBuysFromPlan(plan([{ ...group('a', 0), items: [] }])),
    ).toEqual([]);
  });
});
