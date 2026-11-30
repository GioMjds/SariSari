import { View } from 'react-native';
import { FontAwesome } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { StyledText } from '@/components/elements';
import { MoneyText } from '@/components/ui';

interface StocktakeVarianceSummaryProps {
  totalProducts: number;
  varianceCount: number;
  reasonsPicked: number;
  shortPesos: number;
  extraPesos: number;
  netVariancePesos: number;
}

// Net impact leads; short and extra stay separate so a big loss is not hidden by a small gain.
export function StocktakeVarianceSummary({
  totalProducts,
  varianceCount,
  reasonsPicked,
  shortPesos,
  extraPesos,
  netVariancePesos,
}: StocktakeVarianceSummaryProps) {
  const { t } = useTranslation('stocktake');
  const reasonsPct = varianceCount > 0 ? Math.round((reasonsPicked / varianceCount) * 100) : 100;
  const reasonsText = t('reasonsProgress', { picked: reasonsPicked, total: varianceCount });

  return (
    <View className="bg-paper-50 rounded-2xl p-4 border border-paper-300 gap-y-3 mb-4">
      <View>
        <StyledText variant="semibold" className="text-ink-600 text-xs">
          {t('netLabel')}
        </StyledText>
        <MoneyText
          value={netVariancePesos}
          size="xl"
          variant={netVariancePesos < 0 ? 'danger' : 'default'}
        />
        <StyledText variant="regular" className="text-ink-700 text-sm">
          {t('linesWithVariance', { variances: varianceCount, total: totalProducts })}
        </StyledText>
      </View>

      <View className="flex-row gap-x-2">
        <View className="flex-1 bg-semantic-danger-50 rounded-xl p-3 gap-y-0.5">
          <View className="flex-row items-center gap-x-1">
            <FontAwesome name="arrow-down" size={11} color="#C13030" />
            <StyledText variant="semibold" className="text-ink-700 text-xs">
              {t('shortLabel')}
            </StyledText>
          </View>
          <MoneyText value={shortPesos} size="md" variant="danger" />
        </View>
        <View className="flex-1 bg-semantic-info-50 rounded-xl p-3 gap-y-0.5">
          <View className="flex-row items-center gap-x-1">
            <FontAwesome name="arrow-up" size={11} color="#2E6FA8" />
            <StyledText variant="semibold" className="text-ink-700 text-xs">
              {t('extraLabel')}
            </StyledText>
          </View>
          <MoneyText value={extraPesos} size="md" />
        </View>
      </View>

      {varianceCount > 0 ? (
        <View className="gap-y-1.5">
          <StyledText variant="semibold" className="text-ink-700 text-sm">
            {reasonsText}
          </StyledText>
          <View
            accessible
            accessibilityRole="progressbar"
            accessibilityLabel={reasonsText}
            accessibilityValue={{ min: 0, max: 100, now: reasonsPct }}
            className="h-1.5 rounded-full bg-paper-300 overflow-hidden"
          >
            <View
              className={`h-full rounded-full ${reasonsPct === 100 ? 'bg-sage-500' : 'bg-persimmon-500'}`}
              style={{ width: `${reasonsPct}%` }}
            />
          </View>
        </View>
      ) : null}
    </View>
  );
}
