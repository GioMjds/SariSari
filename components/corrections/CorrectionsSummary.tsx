import { memo } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { StyledText } from '@/components/elements';
import { formatPesos } from '@/lib';

interface CorrectionsSummaryProps {
  shown: number;
  total: number;
  volume: number;
  hasMore: boolean;
}

export const CorrectionsSummary = memo(function CorrectionsSummary({
  shown,
  total,
  volume,
  hasMore,
}: CorrectionsSummaryProps) {
  const { t } = useTranslation('corrections');

  return (
    <View className="bg-paper-50 rounded-2xl border border-ink-100 px-4 py-3 mb-3 flex-row items-center justify-between">
      <View className="flex-1 pr-3">
        <StyledText variant="semibold" className="text-ink-800 text-sm">
          {t(hasMore ? 'showing_count_loaded' : 'showing_count', {
            count: shown,
            total,
          })}
        </StyledText>
        {hasMore ? (
          <StyledText variant="regular" className="text-ink-600 text-xs mt-0.5">
            {t('loaded_note')}
          </StyledText>
        ) : null}
      </View>
      <View className="items-end">
        <StyledText variant="regular" className="text-ink-600 text-xs">
          {t('volume')}
        </StyledText>
        <StyledText
          variant="extrabold"
          className="text-cinnamon-600 text-base"
          style={{ fontVariant: ['tabular-nums'] }}
        >
          {formatPesos(volume)}
        </StyledText>
      </View>
    </View>
  );
});
