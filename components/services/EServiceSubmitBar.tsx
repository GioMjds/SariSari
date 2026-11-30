import { StyledText } from '@/components/elements';
import { Pressable, View } from 'react-native';

export const ESERVICE_SUBMIT_BAR_HEIGHT = 76;
/** Extra room the bar needs while it shows a two-line error. */
export const ESERVICE_ERROR_HEIGHT = 44;

interface EServiceSubmitBarProps {
  label: string;
  loading: boolean;
  onPress: () => void;
  /** Shown above the button so it is visible wherever the form is scrolled. */
  error?: string | null;
}

/** Full-width primary action with its error, placed inside the sticky bottom bar. */
export function EServiceSubmitBar({
  label,
  loading,
  onPress,
  error,
}: EServiceSubmitBarProps) {
  return (
    <View>
      {error ? (
        <StyledText
          variant="semibold"
          accessibilityRole="alert"
          accessibilityLiveRegion="assertive"
          className="text-sm text-semantic-danger mb-2"
        >
          {error}
        </StyledText>
      ) : null}
      <Pressable
        onPress={onPress}
        disabled={loading}
        accessibilityRole="button"
        accessibilityState={{ disabled: loading, busy: loading }}
        style={{ minHeight: 52 }}
        className={`items-center justify-center rounded-xl bg-persimmon-600 active:opacity-80 ${loading ? 'opacity-60' : ''}`}
      >
        <StyledText variant="extrabold" className="text-base text-paper-50">
          {label}
        </StyledText>
      </Pressable>
    </View>
  );
}
