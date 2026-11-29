import { Pressable, View } from 'react-native';
import { FontAwesome } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { StyledText } from '@/components/elements';
import { SariMascot } from '@/components/mascot';
import { ICON } from './iconColors';

/** Inline notice above a list that still shows its last loaded data. */
export function RefreshFailedBanner({ onRetry }: { onRetry: () => void }) {
  const { t } = useTranslation('receiving');
  return (
    <View
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
      style={{ minHeight: 48 }}
      className="flex-row items-center gap-2 bg-semantic-danger-50 border border-semantic-danger-100 rounded-xl pl-3 pr-1 mb-3"
    >
      <FontAwesome name="exclamation-circle" size={13} color={ICON.danger} />
      <StyledText
        variant="medium"
        className="flex-1 text-xs text-semantic-danger"
      >
        {t('refreshFailed')}
      </StyledText>
      <Pressable
        onPress={onRetry}
        accessibilityRole="button"
        style={{ minHeight: 44 }}
        className="px-3 items-center justify-center rounded-lg active:bg-semantic-danger-100"
      >
        <StyledText variant="semibold" className="text-xs text-semantic-danger">
          {t('retry')}
        </StyledText>
      </Pressable>
    </View>
  );
}

/** Full-body state for a first load that failed, with no data to show. */
export function LoadErrorState({ onRetry }: { onRetry: () => void }) {
  const { t } = useTranslation('receiving');
  return (
    <View className="flex-1 items-center justify-center px-8">
      <SariMascot state="error" size={120} />
      <StyledText
        variant="semibold"
        className="text-ink-800 text-sm text-center mt-3"
        accessibilityRole="alert"
      >
        {t('errorLoad')}
      </StyledText>
      <Pressable
        onPress={onRetry}
        accessibilityRole="button"
        style={{ minHeight: 48 }}
        className="mt-4 px-6 rounded-xl bg-ink-900 items-center justify-center active:opacity-80"
      >
        <StyledText variant="semibold" className="text-sm text-paper-50">
          {t('retry')}
        </StyledText>
      </Pressable>
    </View>
  );
}
