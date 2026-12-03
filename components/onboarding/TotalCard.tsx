import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { useTranslation } from 'react-i18next';
import { StyledText } from '@/components/elements';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { formatPesos } from '@/lib/money';

interface TotalCardProps {
  amount: number;
  items: number;
}

/** The cinnamon total; it bumps each time the amount changes. */
export function TotalCard({ amount, items }: TotalCardProps) {
  const { t } = useTranslation('onboarding');
  const reduced = useReducedMotion();
  const bump = useSharedValue(1);
  useEffect(() => {
    if (reduced || amount === 0) return;
    bump.value = withSequence(
      withTiming(1.08, { duration: 120 }),
      withTiming(1, { duration: 160 }),
    );
  }, [amount, reduced, bump]);
  const style = useAnimatedStyle(() => ({
    transform: [{ scale: bump.value }],
  }));

  return (
    <View
      accessible
      accessibilityLabel={t('totalA11y', {
        total: formatPesos(amount),
        count: items,
      })}
      className="flex-row items-center justify-between rounded-card bg-cinnamon-500 px-4 py-3"
    >
      <StyledText variant="medium" className="text-sm text-paper-50">
        {t('totalLabel', { count: items })}
      </StyledText>
      <Animated.View style={style}>
        <StyledText
          variant="extrabold"
          className="text-2xl text-paper-50"
          style={{ fontVariant: ['tabular-nums'] }}
        >
          {formatPesos(amount)}
        </StyledText>
      </Animated.View>
    </View>
  );
}
