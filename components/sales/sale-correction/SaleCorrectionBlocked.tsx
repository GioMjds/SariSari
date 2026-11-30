import { StyledText } from '@/components/elements';
import { ICON_COLOR } from '@/lib/theme';
import { FontAwesome } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';
import type { CorrectionBlock } from './useSaleCorrection';

interface SaleCorrectionBlockedProps {
  /** Null means the sale was not found. */
  reason: CorrectionBlock;
  windowHours: number;
  onBack: () => void;
}

const ICON = {
  cancelled: 'ban',
  window: 'clock-o',
  missing: 'search',
} as const;

// Replaces the form when the sale cannot be corrected, with the reason and a way out.
export function SaleCorrectionBlocked({
  reason,
  windowHours,
  onBack,
}: SaleCorrectionBlockedProps) {
  const { t } = useTranslation('corrections');
  const kind = reason ?? 'missing';
  const message =
    kind === 'cancelled'
      ? t('sc_blocked_cancelled')
      : kind === 'window'
        ? t('void_window_locked', { hours: windowHours })
        : t('sc_blocked_missing');

  return (
    <View className="flex-1 items-center justify-center px-8">
      <View className="w-16 h-16 rounded-full bg-paper-100 border border-ink-100 items-center justify-center mb-4">
        <FontAwesome name={ICON[kind]} size={24} color={ICON_COLOR.inkMuted} />
      </View>
      <StyledText
        variant="extrabold"
        accessibilityRole="header"
        className="text-ink-900 text-lg text-center"
      >
        {t('sc_blocked_title')}
      </StyledText>
      <StyledText variant="regular" className="text-ink-700 text-sm text-center mt-1.5">
        {message}
      </StyledText>
      <Pressable
        onPress={onBack}
        accessibilityRole="button"
        accessibilityLabel={t('sc_back_to_resibo')}
        className="mt-6 min-h-12 px-6 rounded-xl bg-persimmon-600 items-center justify-center active:bg-persimmon-700"
      >
        <StyledText variant="extrabold" className="text-paper-50 text-base">
          {t('sc_back_to_resibo')}
        </StyledText>
      </Pressable>
    </View>
  );
}
