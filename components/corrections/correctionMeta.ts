import { useCallback } from 'react';
import type { FontAwesome } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import type { CorrectionKind } from '@/types/corrections.types';

type Glyph = keyof typeof FontAwesome.glyphMap;

export type PillVariant = 'danger' | 'warning' | 'info' | 'neutral';

interface KindMeta {
  variant: PillVariant;
  labelKey: string;
}

const KIND_META: Record<CorrectionKind, KindMeta> = {
  void: { variant: 'danger', labelKey: 'kind_badge_void' },
  refund: { variant: 'warning', labelKey: 'kind_badge_refund' },
  price_correction: { variant: 'info', labelKey: 'kind_badge_price_correction' },
};

export const getKindMeta = (kind: CorrectionKind): KindMeta =>
  KIND_META[kind] ?? { variant: 'neutral', labelKey: 'kind_badge_void' };

const REASON_ICON: Record<string, Glyph> = {
  customer_changed_mind: 'user-times',
  misprinted_price: 'tag',
  wrong_item_scanned: 'barcode',
  returned_damaged: 'exclamation-circle',
  returned_other: 'refresh',
  shelf_price_changed: 'tags',
  other: 'info-circle',
};

export const getReasonIcon = (code: string): Glyph =>
  REASON_ICON[code] ?? 'info-circle';

/** Unknown codes still read as words instead of snake_case. */
export const humanizeReasonCode = (code: string): string =>
  code
    .split('_')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');

/** Stable translator for reason codes; reused by the card and the search index. */
export function useReasonLabel(): (code: string) => string {
  const { t } = useTranslation('corrections');
  return useCallback(
    (code: string) =>
      t(`reason_${code}`, { defaultValue: humanizeReasonCode(code) }),
    [t],
  );
}
