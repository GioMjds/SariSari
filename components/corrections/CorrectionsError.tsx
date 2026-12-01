import { memo } from 'react';
import { Pressable, View } from 'react-native';
import { FontAwesome } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { StyledText } from '@/components/elements';
import { SariMascot } from '@/components/mascot';
import { ICON_COLOR } from '@/lib/theme';

interface RetryProps {
  onRetry: () => void;
}

/** Full-body state for a first load that failed, with no data to show. */
export const CorrectionsLoadError = memo(function CorrectionsLoadError({
  onRetry,
}: RetryProps) {
  const { t } = useTranslation('corrections');
  return (
    <View className="flex-1 items-center justify-center px-8">
      <SariMascot state="error" size={120} animated={false} />
      <StyledText
        variant="extrabold"
        accessibilityRole="alert"
        className="text-ink-900 text-base text-center mt-3"
      >
        {t('error_load_title')}
      </StyledText>
      <StyledText
        variant="regular"
        className="text-ink-600 text-sm text-center mt-1"
      >
        {t('error_load_hint')}
      </StyledText>
      <Pressable
        onPress={onRetry}
        accessibilityRole="button"
        accessibilityLabel={t('retry')}
        style={{ minHeight: 48 }}
        className="mt-4 px-6 rounded-xl bg-persimmon-600 items-center justify-center active:bg-persimmon-700"
      >
        <StyledText variant="semibold" className="text-sm text-paper-50">
          {t('retry')}
        </StyledText>
      </Pressable>
    </View>
  );
});

/** Notice above a list that still shows its last loaded records. */
export const CorrectionsRefreshFailed = memo(function CorrectionsRefreshFailed({
  onRetry,
}: RetryProps) {
  const { t } = useTranslation('corrections');
  return (
    <View
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
      style={{ minHeight: 48 }}
      className="flex-row items-center gap-2 bg-semantic-danger-50 border border-semantic-danger-100 rounded-xl pl-3 pr-1 mb-3"
    >
      <FontAwesome
        name="exclamation-circle"
        size={14}
        color={ICON_COLOR.danger}
      />
      <StyledText
        variant="medium"
        className="flex-1 text-xs text-semantic-danger"
      >
        {t('refresh_failed')}
      </StyledText>
      <Pressable
        onPress={onRetry}
        accessibilityRole="button"
        accessibilityLabel={t('retry')}
        style={{ minHeight: 44 }}
        className="px-3 items-center justify-center rounded-lg active:bg-semantic-danger-100"
      >
        <StyledText variant="semibold" className="text-xs text-semantic-danger">
          {t('retry')}
        </StyledText>
      </Pressable>
    </View>
  );
});
