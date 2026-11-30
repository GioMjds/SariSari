import type { FontAwesome } from '@expo/vector-icons';
import { formatPesos } from '@/lib/money';

export type CorrectionMode = 'void' | 'refund';
// The shared correction pieces also serve the price-correction screen.
export type CorrectionUiMode = CorrectionMode | 'price';

export interface ImpactLine {
  icon: keyof typeof FontAwesome.glyphMap;
  /** Key in the `corrections` i18n namespace. */
  key: string;
  params?: Record<string, string>;
}

// What the owner is about to cause, worded for this mode and payment type.
export function getImpactLines(
  mode: CorrectionUiMode,
  paymentType: 'cash' | 'credit',
  total: number,
  customerName?: string,
): ImpactLine[] {
  if (mode === 'price') {
    const name = customerName?.trim();
    const utang: ImpactLine[] =
      paymentType === 'credit'
        ? [
            name
              ? { icon: 'book', key: 'sc_impact_price_utang', params: { name } }
              : { icon: 'book', key: 'sc_impact_price_utang_noname' },
          ]
        : [];
    return [
      { icon: 'tag', key: 'sc_impact_price_values' },
      { icon: 'calculator', key: 'sc_impact_price_total' },
      ...utang,
      { icon: 'lock', key: 'sc_impact_audit' },
    ];
  }

  const lines: ImpactLine[] = [
    {
      icon: 'cubes',
      key: mode === 'void' ? 'sc_impact_stock_void' : 'sc_impact_stock_refund',
    },
    { icon: 'minus-circle', key: 'sc_impact_totals' },
  ];

  if (paymentType === 'credit') {
    const amount = formatPesos(total);
    const name = customerName?.trim();
    lines.push(
      name
        ? { icon: 'book', key: 'sc_impact_utang', params: { amount, name } }
        : { icon: 'book', key: 'sc_impact_utang_noname', params: { amount } },
      { icon: 'money', key: 'sc_impact_utang_paid' },
    );
  }

  lines.push({ icon: 'lock', key: 'sc_impact_audit' });
  return lines;
}
