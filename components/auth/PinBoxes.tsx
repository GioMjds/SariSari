import { StyledText } from '@/components/elements/StyledText';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { FC, memo, useEffect } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

export type PinBoxStatus = 'idle' | 'error' | 'success';

interface Props {
  value: string;
  length?: number;
  secure?: boolean;
  status?: PinBoxStatus;
  shakeKey?: number;
  active?: boolean;
  testID?: string;
  accessibilityLabel?: string;
}

const SHAKE_STEP_MS = 55;

// Memoized with primitive props so a keypress re-renders only the boxes that changed.
const SinglePinBox = memo(function SinglePinBox({
  char,
  secure,
  status,
  isCurrent,
}: {
  char?: string | undefined;
  secure: boolean;
  status: PinBoxStatus;
  isCurrent: boolean;
}) {
  const filled = char !== undefined;

  let boxClass =
    'flex-1 max-w-[56px] aspect-square rounded-full border-2 items-center justify-center mx-1 ';
  if (status === 'error') {
    boxClass += 'border-semantic-danger bg-semantic-danger-50';
  } else if (status === 'success') {
    boxClass += 'border-sage-500 bg-sage-50';
  } else if (isCurrent) {
    boxClass += 'border-persimmon-500 bg-paper-50';
  } else if (filled) {
    boxClass += 'border-persimmon-300 bg-persimmon-50';
  } else {
    boxClass += 'border-paper-300 bg-paper-100';
  }

  let dotClass = 'w-3 h-3 rounded-full ';
  if (status === 'error') {
    dotClass += 'bg-semantic-danger';
  } else if (status === 'success') {
    dotClass += 'bg-sage-500';
  } else {
    dotClass += 'bg-persimmon-500';
  }

  return (
    <View className={boxClass}>
      {filled &&
        (secure ? (
          <View className={dotClass} />
        ) : (
          <StyledText
            variant="extrabold"
            maxFontSizeMultiplier={1.3}
            className="text-2xl text-ink-900"
          >
            {char}
          </StyledText>
        ))}
    </View>
  );
});

export const PinBoxes: FC<Props> = ({
  value,
  length = 6,
  secure = true,
  status = 'idle',
  shakeKey = 0,
  active = true,
  testID,
  accessibilityLabel,
}) => {
  const { t } = useTranslation('settings');
  const shift = useSharedValue(0);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    if (shakeKey === 0 || reducedMotion) return;

    shift.value = withSequence(
      withTiming(10, {
        duration: SHAKE_STEP_MS,
        easing: Easing.out(Easing.quad),
      }),
      withTiming(-10, { duration: SHAKE_STEP_MS * 2 }),
      withTiming(6, { duration: SHAKE_STEP_MS * 2 }),
      withTiming(0, { duration: SHAKE_STEP_MS }),
    );
  }, [shakeKey, reducedMotion, shift]);

  const shakeStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: shift.value }],
  }));

  return (
    <View testID={testID} className="w-full flex-row justify-center">
      <Animated.View
        accessible
        accessibilityRole="text"
        accessibilityLabel={accessibilityLabel}
        accessibilityValue={{
          text: t('pin.progress_a11y', { count: value.length, total: length }),
        }}
        style={shakeStyle}
        className="w-full max-w-[384px] flex-row justify-center"
      >
        {Array.from({ length }, (_, idx) => {
          const char = value[idx];
          const isCurrent = active && idx === value.length && status === 'idle';

          return (
            <SinglePinBox
              key={idx}
              char={char}
              secure={secure}
              status={status}
              isCurrent={isCurrent}
            />
          );
        })}
      </Animated.View>
    </View>
  );
};
