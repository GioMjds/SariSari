import type { SupplierShortageRow } from '@/types/deliveries.types';
import { buildShortageItems, summarizeShortage } from '../shortageReport';

const row = (
  id: string,
  over: Partial<SupplierShortageRow> = {},
): SupplierShortageRow => ({
  supplierId: id,
  supplierName: id,
  receipts: 1,
  lines: 10,
  shortLines: 0,
  shortageQty: 0,
  shortageValue: 0,
  shortageRate: 0,
  ...over,
});

describe('buildShortageItems', () => {
  it('puts the costliest shortage first, then a heading and the full suppliers', () => {
    const items = buildShortageItems([
      row('Zed'),
      row('Low', { shortLines: 1, shortageValue: 50 }),
      row('Amy'),
      row('High', { shortLines: 2, shortageValue: 400 }),
    ]);
    expect(items.map((i) => i.key)).toEqual([
      's-High',
      's-Low',
      'full-heading',
      'f-Amy',
      'f-Zed',
    ]);
    expect(items[2]).toMatchObject({ type: 'heading', count: 2 });
  });

  it('omits the heading when every supplier is short', () => {
    const items = buildShortageItems([row('A', { shortLines: 1 })]);
    expect(items.map((i) => i.type)).toEqual(['short']);
  });

  it('returns nothing for no rows', () => {
    expect(buildShortageItems([])).toEqual([]);
  });
});

describe('summarizeShortage', () => {
  it('totals value and lines and counts short suppliers', () => {
    const s = summarizeShortage([
      row('A', { lines: 10, shortLines: 2, shortageValue: 300 }),
      row('B', { lines: 30 }),
    ]);
    expect(s).toMatchObject({
      value: 300,
      suppliers: 2,
      shortSuppliers: 1,
      lines: 40,
      shortLines: 2,
    });
    expect(s.rate).toBeCloseTo(0.05);
  });

  it('keeps the rate at 0 with no lines', () => {
    expect(summarizeShortage([]).rate).toBe(0);
  });
});
