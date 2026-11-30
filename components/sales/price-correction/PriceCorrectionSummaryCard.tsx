import { StyledText } from '@/components/elements';
import { formatPesos } from '@/lib/money';
import { memo } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

interface PriceCorrectionSummaryCardProps {
  originalTotal: number;
  updatedTotal: number;
  totalDelta: number;
}

const TABULAR = { fontVariant: ['tabular-nums' as const] };

// Live recalculation: old total, difference, and the new total the sale will carry.
export const PriceCorrectionSummaryCard = memo(function PriceCorrectionSummaryCard({
  originalTotal,
  updatedTotal,
  totalDelta,
}: PriceCorrectionSummaryCardProps) {
  const { t } = useTranslation('corrections');
  const deltaClass =
    totalDelta < 0
      ? 'text-sage-700'
      : totalDelta > 0
        ? 'text-semantic-warning-700'
        : 'text-ink-500';

  return (
    <View className="bg-paper-50 rounded-2xl border border-ink-100 shadow-paper p-4 gap-2.5">
      <StyledText variant="extrabold" className="text-cinnamon-500 label-caps">
        {t('pc_summary_title')}
      </StyledText>
      <View className="flex-row justify-between items-center">
        <StyledText variant="regular" className="text-ink-700 text-sm">
          {t('pc_summary_original')}
        </StyledText>
        <StyledText variant="semibold" className="text-ink-800 text-sm" style={TABULAR}>
          {formatPesos(originalTotal)}
        </StyledText>
      </View>
      <View className="flex-row justify-between items-center">
        <StyledText variant="regular" className="text-ink-700 text-sm">
          {t('pc_summary_delta')}
        </StyledText>
        <StyledText variant="extrabold" className={`text-sm ${deltaClass}`} style={TABULAR}>
          {totalDelta > 0 ? '+' : ''}
          {formatPesos(totalDelta)}
        </StyledText>
      </View>
      <View className="flex-row justify-between items-center pt-3 border-t border-ink-200">
        <StyledText variant="extrabold" className="text-ink-900 text-sm">
          {t('pc_summary_updated')}
        </StyledText>
        <StyledText variant="black" className="text-cinnamon-600 text-2xl" style={TABULAR}>
          {formatPesos(updatedTotal)}
        </StyledText>
      </View>
    </View>
  );
});
