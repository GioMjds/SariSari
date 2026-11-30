import { ICON_COLOR } from '@/lib/theme';
import type { SaleWithItems } from '@/types';
import { getCancelledKind, getSaleKind } from '@/utils';
import type { FontAwesome } from '@expo/vector-icons';

type IconName = keyof typeof FontAwesome.glyphMap;

export interface SaleStatus {
  icon: IconName;
  iconColor: string;
  textClass: string;
  text: string;
  totalLabel: string;
  stampLabel: string;
  stampTone: 'ink' | 'persimmon' | 'sage';
  stampRotate: number;
  /** True when the total is shown struck through because the sale no longer counts. */
  voided: boolean;
}

// Amount colour: struck through and muted once the sale no longer counts.
export const amountClass = (voided: boolean) => (voided ? 'text-ink-400 line-through' : 'text-ink-900');

// Maps a sale to the copy, icon and stamp the hero shows for cancelled, utang or cash.
export function getSaleStatus(sale: SaleWithItems, customerName?: string): SaleStatus {
  const cancelled = getCancelledKind(sale);
  if (cancelled) {
    return {
      icon: 'ban',
      iconColor: ICON_COLOR.inkMuted,
      textClass: 'text-ink-700',
      text: `${cancelled.note} · not counted in sales`,
      totalLabel: 'Original total',
      stampLabel: cancelled.stamp,
      stampTone: 'ink',
      stampRotate: -8,
      voided: true,
    };
  }
  if (getSaleKind(sale) === 'credit') {
    return {
      icon: 'book',
      iconColor: ICON_COLOR.persimmonStrong,
      textClass: 'text-persimmon-700',
      text: customerName ? `Added to ${customerName}'s utang` : 'Added to utang',
      totalLabel: 'Amount on utang',
      stampLabel: 'UTANG',
      stampTone: 'persimmon',
      stampRotate: -8,
      voided: false,
    };
  }
  return {
    icon: 'check-circle',
    iconColor: ICON_COLOR.sageStrong,
    textClass: 'text-sage-700',
    text: 'Paid in cash',
    totalLabel: 'Total paid',
    stampLabel: 'CASH',
    stampTone: 'sage',
    stampRotate: 6,
    voided: false,
  };
}
