import type {
  CorrectionKind,
  SaleCorrectionReportRow,
} from '@/types/corrections.types';

export type CorrectionFilter = 'all' | CorrectionKind;

export interface CorrectionCounts {
  all: number;
  void: number;
  refund: number;
  price_correction: number;
}

/** Receipt-style reference, e.g. #SR-0012. */
export const saleRef = (saleId: number): string =>
  `#SR-${String(saleId).padStart(4, '0')}`;

/** One lowercase haystack per row, built once per data change instead of per keystroke. */
export function buildSearchIndex(
  rows: readonly SaleCorrectionReportRow[],
  reasonLabel: (code: string) => string,
): Map<number, string> {
  const index = new Map<number, string>();
  for (const r of rows) {
    index.set(
      r.id,
      [
        String(r.saleId),
        saleRef(r.saleId),
        r.actorUser,
        r.witnessUser ?? '',
        r.actorReasonCode,
        reasonLabel(r.actorReasonCode),
        r.actorNote ?? '',
      ]
        .join(' ')
        .toLowerCase(),
    );
  }
  return index;
}

export function countByKind(
  rows: readonly SaleCorrectionReportRow[],
): CorrectionCounts {
  const c: CorrectionCounts = {
    all: rows.length,
    void: 0,
    refund: 0,
    price_correction: 0,
  };
  for (const r of rows) {
    if (r.kind in c) c[r.kind] += 1;
  }
  return c;
}

export function filterCorrections(
  rows: readonly SaleCorrectionReportRow[],
  kind: CorrectionFilter,
  query: string,
  index: ReadonlyMap<number, string>,
): SaleCorrectionReportRow[] {
  const q = query.trim().toLowerCase();
  if (kind === 'all' && q.length === 0) return rows as SaleCorrectionReportRow[];
  return rows.filter(
    (r) =>
      (kind === 'all' || r.kind === kind) &&
      (q.length === 0 || (index.get(r.id) ?? '').includes(q)),
  );
}

export function sumVolume(rows: readonly SaleCorrectionReportRow[]): number {
  let total = 0;
  for (const r of rows) total += r.saleTotalAtCorrection || 0;
  return total;
}
