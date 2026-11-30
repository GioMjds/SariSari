import { withProf } from '@/utils/perf';
import { TouchableOpacity, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { FontAwesome } from '@expo/vector-icons';
import { useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { StyledText } from '@/components/elements';
import { Skeleton } from '@/components/ui/Skeleton';
import {
  StocktakeClosedState,
  StocktakeCountList,
  StocktakeListSkeleton,
  StocktakeScreenHeader,
  useStocktakeCount,
} from '@/components/inventory/stocktake';

function StocktakeCountScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const { t } = useTranslation('stocktake');
  const {
    sessionId,
    isLoading,
    isOpen,
    groups,
    countsMap,
    totalProducts,
    countedCount,
    progressPct,
    handleAbandon,
    handleFinish,
  } = useStocktakeCount(id);

  if (!isLoading && (!isOpen || !sessionId)) return <StocktakeClosedState />;

  const progressText = t('progressLabel', { counted: countedCount, total: totalProducts });

  return (
    <SafeAreaView className="flex-1 bg-paper-200" edges={['top']}>
      <StocktakeScreenHeader title={t('countTitle')} step={t('stepOfTwo', { step: 1 })}>
        <View className="gap-y-2">
          <View className="flex-row items-center justify-between min-h-[24px]">
            {isLoading ? (
              <>
                <Skeleton width="55%" height={16} />
                <Skeleton width={36} height={14} />
              </>
            ) : (
              <>
                <StyledText variant="extrabold" className="text-ink-900 text-base">
                  {progressText}
                </StyledText>
                <StyledText variant="extrabold" className="text-sage-700 text-sm">
                  {progressPct}%
                </StyledText>
              </>
            )}
          </View>
          <View
            accessible
            accessibilityRole="progressbar"
            accessibilityLabel={progressText}
            accessibilityValue={{ min: 0, max: 100, now: progressPct }}
            className="h-2 rounded-full bg-paper-300 overflow-hidden"
          >
            <View className="h-full bg-sage-500 rounded-full" style={{ width: `${progressPct}%` }} />
          </View>
          <View className="flex-row items-start gap-x-1.5">
            <FontAwesome name="info-circle" size={13} color="#564E45" style={{ marginTop: 2 }} />
            <StyledText variant="regular" className="text-ink-700 text-sm flex-1">
              {t('countHint')}
            </StyledText>
          </View>
        </View>
      </StocktakeScreenHeader>

      {isLoading || !sessionId ? (
        <StocktakeListSkeleton variant="count" />
      ) : (
        <StocktakeCountList sessionId={sessionId} groups={groups} countsMap={countsMap} />
      )}

      <View
        className="bg-paper-50 px-4 pt-3 border-t border-paper-300 flex-row gap-x-3"
        style={{ paddingBottom: Math.max(insets.bottom, 12) }}
      >
        <TouchableOpacity
          onPress={handleAbandon}
          disabled={isLoading}
          accessibilityRole="button"
          accessibilityState={{ disabled: isLoading }}
          className="min-h-[48px] bg-semantic-danger-50 border border-semantic-danger-100 px-4 rounded-xl items-center justify-center"
        >
          <StyledText variant="extrabold" className="text-semantic-danger text-sm">
            {t('discardCta')}
          </StyledText>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={handleFinish}
          disabled={isLoading}
          accessibilityRole="button"
          accessibilityState={{ disabled: isLoading }}
          className={`flex-1 min-h-[48px] rounded-xl flex-row items-center justify-center gap-x-2 ${
            isLoading ? 'bg-paper-300' : 'bg-persimmon-500 active:bg-persimmon-600'
          }`}
        >
          <StyledText
            variant="extrabold"
            className={`text-base ${isLoading ? 'text-ink-600' : 'text-paper-50'}`}
          >
            {t('finishReviewCta')}
          </StyledText>
          <FontAwesome name="arrow-right" size={14} color={isLoading ? '#564E45' : '#FAFAF7'} />
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

export default withProf(StocktakeCountScreen, 'stocktake/count');
