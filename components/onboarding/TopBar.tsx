import { memo } from 'react';
import { Pressable, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { StyledText } from '@/components/elements';
import { STEPS, stepIndex, type StepId } from '@/lib/onboardingFlow';
import { ONBOARDING_COLORS } from './palette';

interface TopBarProps {
  step: StepId;
  /** Omitted on screens where skipping makes no sense (first and last). */
  onSkip?: (() => void) | undefined;
  /** Goes back one screen; omitted where there is no previous practice screen. */
  onBack?: (() => void) | undefined;
}

/** Onboarding top bar: back and step progress dots on the left, Laktawan on the right. */
export const TopBar = memo(function TopBar({
  step,
  onSkip,
  onBack,
}: TopBarProps) {
  const { t } = useTranslation('onboarding');
  const current = stepIndex(step);

  return (
    <View className="min-h-[56px] flex-row items-center justify-between px-4">
      <View className="flex-row items-center gap-x-2">
        {onBack ? (
          <Pressable
            onPress={onBack}
            accessibilityRole="button"
            accessibilityLabel={t('backA11y')}
            className="-ml-3 min-h-[48px] min-w-[48px] items-center justify-center rounded-lg active:bg-paper-300"
          >
            <Ionicons
              name="chevron-back"
              size={24}
              color={ONBOARDING_COLORS.ink}
            />
          </Pressable>
        ) : null}
        <View
          accessible
          accessibilityLabel={t('progressA11y', {
            current: current + 1,
            total: STEPS.length,
          })}
          className="flex-row items-center gap-1.5"
        >
          {STEPS.map((s, i) => (
            <View
              key={s}
              className={`h-2 rounded-full ${
                i === current
                  ? 'w-5 bg-persimmon-600'
                  : i < current
                    ? 'w-2 bg-persimmon-300'
                    : 'w-2 bg-paper-400'
              }`}
            />
          ))}
        </View>
      </View>
      {onSkip ? (
        <Pressable
          onPress={onSkip}
          accessibilityRole="button"
          accessibilityLabel={t('skipA11y')}
          className="min-h-[48px] min-w-[48px] items-center justify-center rounded-lg px-3 active:bg-paper-300"
        >
          <StyledText
            variant="semibold"
            className="text-base text-persimmon-700"
          >
            {t('skip')}
          </StyledText>
        </Pressable>
      ) : null}
    </View>
  );
});
