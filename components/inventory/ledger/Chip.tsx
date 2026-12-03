import { memo } from 'react';
import { StyledText } from '@/components/elements';
import { TouchableOpacity, View } from 'react-native';

interface ChipProps {
  label: string;
  count?: number;
  active: boolean;
  onPress: () => void;
  accessibilityLabel: string;
}

export const Chip = memo(function Chip({
  label,
  count,
  active,
  onPress,
  accessibilityLabel,
}: ChipProps) {
  return (
    <TouchableOpacity
      activeOpacity={0.85}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ selected: active }}
      className={`px-4 py-2.5 min-h-[48px] justify-center rounded-pill flex-row items-center border ${
        active
          ? 'bg-persimmon-600 border-persimmon-600'
          : 'bg-paper-50 border-ink-200 shadow-none'
      }`}
    >
      <StyledText
        variant="extrabold"
        className={`text-xs ${active ? 'text-paper-50' : 'text-ink-700'}`}
      >
        {label}
      </StyledText>
      {count === undefined ? null : (
        <View
          className={`ml-1.5 px-2 py-0.5 rounded-pill ${
            active ? 'bg-paper-50/25' : 'bg-paper-200'
          }`}
        >
          <StyledText
            variant="extrabold"
            className={`text-xs ${active ? 'text-paper-50' : 'text-ink-700'}`}
            style={{ fontVariant: ['tabular-nums'] }}
          >
            {count}
          </StyledText>
        </View>
      )}
    </TouchableOpacity>
  );
});
