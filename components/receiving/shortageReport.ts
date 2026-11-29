import type { SupplierShortageRow } from '@/types/deliveries.types';

export type ShortageListItem =
  | { type: 'short'; key: string; row: SupplierShortageRow }
  | { type: 'heading'; key: string; count: number }
  | { type: 'full'; key: string; row: SupplierShortageRow };

export interface ShortageSummary {
  value: number;
  suppliers: number;
  shortSuppliers: number;
  lines: number;
  shortLines: number;
  /** Short lines over all lines, 0 to 1. */
  rate: number;
}

/** Worst offenders first, then a heading and the suppliers that delivered in full. */
export const buildShortageItems = (
  rows: SupplierShortageRow[],
): ShortageListItem[] => {
  const short = rows
    .filter((r) => r.shortLines > 0)
    .sort(
      (a, b) => b.shortageValue - a.shortageValue || b.shortLines - a.shortLines,
    );
  const full = rows
    .filter((r) => r.shortLines === 0)
    .sort((a, b) => a.supplierName.localeCompare(b.supplierName));
  return [
    ...short.map((row): ShortageListItem => ({
      type: 'short',
      key: `s-${row.supplierId}`,
      row,
    })),
    ...(full.length > 0
      ? [{ type: 'heading', key: 'full-heading', count: full.length } as const]
      : []),
    ...full.map((row): ShortageListItem => ({
      type: 'full',
      key: `f-${row.supplierId}`,
      row,
    })),
  ];
};

export const summarizeShortage = (
  rows: SupplierShortageRow[],
): ShortageSummary => {
  const s: ShortageSummary = {
    value: 0,
    suppliers: rows.length,
    shortSuppliers: 0,
    lines: 0,
    shortLines: 0,
    rate: 0,
  };
  for (const r of rows) {
    s.value += r.shortageValue;
    s.lines += r.lines;
    s.shortLines += r.shortLines;
    if (r.shortLines > 0) s.shortSuppliers += 1;
  }
  s.rate = s.lines > 0 ? s.shortLines / s.lines : 0;
  return s;
};
