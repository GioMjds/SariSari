import { FC, ReactNode, memo, useCallback } from 'react';
import { Pressable, View, type PressableStateCallbackType } from 'react-native';
import { FontAwesome } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useTranslation } from 'react-i18next';
import { StyledText } from '@/components/elements/StyledText';
import { ICON_COLOR } from '@/lib/theme';

interface Props {
  onDigit: (digit: string) => void;
  onBackspace: () => void;
  disabled?: boolean;
  leftSlot?: ReactNode;
}

const ROWS: readonly (readonly string[])[] = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
];

const KEY_BASE = 'flex-1 mx-1.5 h-20 rounded-2xl items-center justify-center';
const DIGIT_KEY_CLASS = `${KEY_BASE} bg-paper-50 border border-paper-300 shadow-sm`;

// Pressed look as a style function; NativeWind active: classes add a per-node interaction wrapper.
const PRESSED_KEY = { backgroundColor: '#F2F0E8', transform: [{ scale: 0.95 }] }; // paper-100
const keyStyle = ({ pressed }: PressableStateCallbackType) =>
  pressed ? PRESSED_KEY : null;

interface PinKeyProps {
  digit: string;
  onDigit: (digit: string) => void;
  disabled: boolean;
}

// Memoized so a keypress re-renders only keys whose props changed.
const PinKey = memo(function PinKey({ digit, onDigit, disabled }: PinKeyProps) {
  const onPress = useCallback(() => {
    onDigit(digit);
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  }, [digit, onDigit]);

  return (
    <Pressable
      testID={`pin-key-${digit}`}
      accessibilityRole="button"
      accessibilityLabel={digit}
      disabled={disabled}
      onPress={onPress}
      className={DIGIT_KEY_CLASS}
      style={keyStyle}
    >
      <StyledText
        variant="semibold"
        maxFontSizeMultiplier={1.4}
        className="text-4xl text-ink-900"
      >
        {digit}
      </StyledText>
    </Pressable>
  );
});

const BackspaceKey = memo(function BackspaceKey({
  onBackspace,
  disabled,
  label,
}: {
  onBackspace: () => void;
  disabled: boolean;
  label: string;
}) {
  return (
    <Pressable
      testID="pin-key-backspace"
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      onPress={onBackspace}
      className={KEY_BASE}
      style={keyStyle}
    >
      <FontAwesome name="angle-left" size={36} color={ICON_COLOR.inkMuted} />
    </Pressable>
  );
});

export const PinPad: FC<Props> = memo(function PinPad({
  onDigit,
  onBackspace,
  disabled = false,
  leftSlot,
}: Props) {
  const { t } = useTranslation('settings');

  return (
    <View
      className={`w-full items-center pb-2 ${disabled ? 'opacity-40' : ''}`}
    >
      <View className="w-full max-w-md px-2">
        {ROWS.map((row) => (
          <View key={row.join('')} className="flex-row w-full mb-3">
            {row.map((digit) => (
              <PinKey
                key={digit}
                digit={digit}
                onDigit={onDigit}
                disabled={disabled}
              />
            ))}
          </View>
        ))}
        <View className="flex-row w-full">
          {/* Left Slot (Biometrics or Empty) */}
          <View className="flex-1 mx-1.5 h-20 items-center justify-center">
            {leftSlot}
          </View>
          <PinKey digit="0" onDigit={onDigit} disabled={disabled} />
          <BackspaceKey
            onBackspace={onBackspace}
            disabled={disabled}
            label={t('pin.key_backspace')}
          />
        </View>
      </View>
    </View>
  );
});
