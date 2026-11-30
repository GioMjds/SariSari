import { StyledText } from '@/components/elements';
import {
  CorrectionImpactList,
  getImpactLines,
} from '@/components/sales/sale-correction';
import { formatPesos } from '@/lib/money';
import { ICON_COLOR } from '@/lib/theme';
import { FontAwesome } from '@expo/vector-icons';
import { memo } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

interface PriceCorrectionSummaryCardProps {
  originalTotal: number;
  updatedTotal: number;
  totalDelta: number;
  paymentType: 'cash' | 'credit';
  customerName?: string | undefined;
}

const TABULAR = { fontVariant: ['tabular-nums' as const] };

// Hero card, same shape as the void/refund one: mode pill, big live total, then what will happen.
export const PriceCorrectionSummaryCard = memo(function PriceCorrectionSummaryCard({
  originalTotal,
  updatedTotal,
  totalDelta,
  paymentType,
  customerName,
}: PriceCorrectionSummaryCardProps) {
  const { t } = useTranslation('corrections');
  const deltaClass =
    totalDelta < 0
      ? 'text-sage-700'
      : totalDelta > 0
        ? 'text-semantic-warning-700'
        : 'text-ink-500';

  return (
    <View className="bg-paper-50 rounded-2xl border border-ink-100 shadow-paper overflow-hidden">
      <View className="px-4 pt-4 pb-3">
        <View className="self-start flex-row items-center gap-1.5 px-2.5 py-1 rounded-full border bg-cinnamon-50 border-cinnamon-200">
          <FontAwesome name="pencil" size={12} color={ICON_COLOR.cinnamon} />
          <StyledText variant="extrabold" className="text-xs label-caps text-cinnamon-950">
            {t('kind_price_correction')}
          </StyledText>
        </View>

        <StyledText variant="medium" className="text-ink-500 text-xs mt-3">
          {t('pc_summary_new')}
        </StyledText>
        <StyledText
          variant="black"
          className="text-ink-900 text-4xl"
          style={TABULAR}
          accessibilityLabel={formatPesos(updatedTotal)}
        >
          {formatPesos(updatedTotal)}
        </StyledText>

        <View className="flex-row items-center gap-2 mt-1.5">
          <StyledText variant="medium" className="text-ink-700 text-sm" style={TABULAR}>
            {t('pc_summary_was', { amount: formatPesos(originalTotal) })}
          </StyledText>
          {totalDelta !== 0 && (
            <StyledText variant="extrabold" className={`text-sm ${deltaClass}`} style={TABULAR}>
              {totalDelta > 0 ? '+' : ''}
              {formatPesos(totalDelta)}
            </StyledText>
          )}
        </View>
      </View>

      <CorrectionImpactList
        lines={getImpactLines('price', paymentType, updatedTotal, customerName)}
      />
    </View>
  );
});
