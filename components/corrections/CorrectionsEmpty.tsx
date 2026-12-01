import { memo } from 'react';
import { ActivityIndicator, Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { StyledText } from '@/components/elements';
import { SariMascot } from '@/components/mascot';
import { ICON_COLOR } from '@/lib/theme';

interface CorrectionsEmptyProps {
  /** True when rows exist but search or filter hides them all. */
  filtered: boolean;
  hasMore: boolean;
  isLoadingMore: boolean;
  onClear: () => void;
  onLoadMore: () => void;
}

const BUTTON =
  'mt-3 px-5 rounded-xl border border-ink-200 bg-paper-50 items-center justify-center flex-row active:bg-paper-100';

export const CorrectionsEmpty = memo(function CorrectionsEmpty({
  filtered,
  hasMore,
  isLoadingMore,
  onClear,
  onLoadMore,
}: CorrectionsEmptyProps) {
  const { t } = useTranslation('corrections');

  if (!filtered) {
    return (
      <View className="bg-paper-50 p-8 rounded-2xl border border-dashed border-ink-200 items-center my-6">
        <SariMascot state="empty" size={120} animated={false} />
        <StyledText
          variant="extrabold"
          className="text-ink-900 text-base text-center mt-3"
        >
          {t('empty_report')}
        </StyledText>
        <StyledText
          variant="regular"
          className="text-ink-600 text-sm text-center mt-1.5"
        >
          {t('empty_report_desc')}
        </StyledText>
      </View>
    );
  }

  return (
    <View className="items-center py-8 px-4">
      <SariMascot state="empty" size={104} animated={false} />
      <StyledText
        variant="extrabold"
        className="text-ink-900 text-base text-center mt-3"
      >
        {t('no_matching_title')}
      </StyledText>
      <StyledText
        variant="regular"
        className="text-ink-600 text-sm text-center mt-1"
      >
        {t('no_matching_desc')}
      </StyledText>
      <Pressable
        onPress={onClear}
        accessibilityRole="button"
        accessibilityLabel={t('clear_filters')}
        className={BUTTON}
        style={{ minHeight: 48 }}
      >
        <StyledText variant="semibold" className="text-ink-800 text-sm">
          {t('clear_filters')}
        </StyledText>
      </Pressable>
      {hasMore ? (
        <Pressable
          onPress={onLoadMore}
          disabled={isLoadingMore}
          accessibilityRole="button"
          accessibilityLabel={t('load_more')}
          accessibilityState={{ disabled: isLoadingMore, busy: isLoadingMore }}
          className={BUTTON}
          style={{ minHeight: 48 }}
        >
          {isLoadingMore ? (
            <ActivityIndicator size="small" color={ICON_COLOR.cinnamon} />
          ) : (
            <StyledText variant="semibold" className="text-ink-800 text-sm">
              {t('load_more')}
            </StyledText>
          )}
        </Pressable>
      ) : null}
    </View>
  );
});
