import {
  buildSearchIndex,
  countByKind,
  filterCorrections,
  saleRef,
  sumVolume,
} from '@/components/corrections/correctionsFilter';
import type { SaleCorrectionReportRow } from '@/types/corrections.types';

const row = (over: Record<string, unknown>): SaleCorrectionReportRow =>
  ({
    id: 1,
    saleId: 12,
    kind: 'void',
    actorReasonCode: 'other',
    actorNote: null,
    actorUser: 'Nena',
    witnessUser: null,
    refundPaymentType: null,
    createdAt: new Date('2026-01-01'),
    saleTotalAtCorrection: 100,
    ...over,
  }) as SaleCorrectionReportRow;

const rows = [
  row({ id: 1, saleId: 12, kind: 'void', actorUser: 'Nena' }),
  row({
    id: 2,
    saleId: 345,
    kind: 'refund',
    actorReasonCode: 'returned_damaged',
    actorUser: 'Lito',
    witnessUser: 'Pedro',
    saleTotalAtCorrection: 250,
  }),
  row({
    id: 3,
    saleId: 7,
    kind: 'price_correction',
    actorUser: 'Aling Rosa',
    actorNote: 'Shelf tag was old',
  }),
] as SaleCorrectionReportRow[];

const labels: Record<string, string> = { returned_damaged: 'Returned damaged' };
const index = buildSearchIndex(rows, (c) => labels[c] ?? c);
const ids = (r: SaleCorrectionReportRow[]) => r.map((x) => x.id);

describe('correctionsFilter', () => {
  it('formats sale ref', () => {
    expect(saleRef(12)).toBe('#SR-0012');
  });

  it('counts by kind', () => {
    expect(countByKind(rows)).toEqual({
      all: 3,
      void: 1,
      refund: 1,
      price_correction: 1,
    });
  });

  it('returns all rows for no filter and blank query', () => {
    expect(ids(filterCorrections(rows, 'all', '   ', index))).toEqual([1, 2, 3]);
  });

  it('filters by kind', () => {
    expect(ids(filterCorrections(rows, 'refund', '', index))).toEqual([2]);
  });

  it('searches sale id, ref, actor, witness, translated reason and note', () => {
    expect(ids(filterCorrections(rows, 'all', '345', index))).toEqual([2]);
    expect(ids(filterCorrections(rows, 'all', '#sr-0007', index))).toEqual([3]);
    expect(ids(filterCorrections(rows, 'all', 'nena', index))).toEqual([1]);
    expect(ids(filterCorrections(rows, 'all', 'pedro', index))).toEqual([2]);
    expect(ids(filterCorrections(rows, 'all', 'returned damaged', index))).toEqual([2]);
    expect(ids(filterCorrections(rows, 'all', 'old', index))).toEqual([3]);
  });

  it('combines kind and query', () => {
    expect(ids(filterCorrections(rows, 'void', 'nena', index))).toEqual([1]);
    expect(ids(filterCorrections(rows, 'refund', 'nena', index))).toEqual([]);
  });

  it('sums volume', () => {
    expect(sumVolume(rows)).toBe(450);
  });
});
