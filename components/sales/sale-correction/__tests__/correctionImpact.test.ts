import { getImpactLines } from '../correctionImpact';

const keys = (lines: { key: string }[]) => lines.map((l) => l.key);

describe('getImpactLines', () => {
  it('cash void restores stock and leaves totals, with no utang lines', () => {
    const k = keys(getImpactLines('void', 'cash', 12500));
    expect(k).toEqual(['sc_impact_stock_void', 'sc_impact_totals', 'sc_impact_audit']);
  });

  it('cash refund uses the returned-items stock wording', () => {
    expect(keys(getImpactLines('refund', 'cash', 12500))[0]).toBe('sc_impact_stock_refund');
  });

  it('utang names the customer and mentions paid-back cash', () => {
    const lines = getImpactLines('void', 'credit', 12500, ' Aling Rosa ');
    expect(keys(lines)).toContain('sc_impact_utang_paid');
    const utang = lines.find((l) => l.key === 'sc_impact_utang');
    expect(utang?.params?.['name']).toBe('Aling Rosa');
  });

  it('utang without a name falls back to the generic line', () => {
    expect(keys(getImpactLines('refund', 'credit', 500))).toContain('sc_impact_utang_noname');
  });

  it('price mode leaves stock alone and only adjusts utang for credit', () => {
    expect(keys(getImpactLines('price', 'cash', 500))).toEqual([
      'sc_impact_price_values',
      'sc_impact_price_total',
      'sc_impact_audit',
    ]);
    expect(keys(getImpactLines('price', 'credit', 500, 'Rosa'))).toContain('sc_impact_price_utang');
  });
});
