import { TextInput, View } from 'react-native';
import { StyledText } from '@/components/elements';
import { ONBOARDING_COLORS } from './palette';

interface NameFieldProps {
  label: string;
  hint: string;
  placeholder: string;
  value: string;
  onChangeText: (text: string) => void;
  onSubmit: () => void;
  /** Shown under the field and announced when set. */
  error?: string | undefined;
}

/** Labelled single-line name input used on the first and last screens. */
export function NameField({
  label,
  hint,
  placeholder,
  value,
  onChangeText,
  onSubmit,
  error,
}: NameFieldProps) {
  return (
    <View>
      <StyledText variant="medium" className="mb-1 text-sm text-ink-700">
        {label}
      </StyledText>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={ONBOARDING_COLORS.muted}
        autoCapitalize="words"
        autoCorrect={false}
        maxLength={60}
        returnKeyType="done"
        onSubmitEditing={onSubmit}
        accessibilityLabel={label}
        accessibilityHint={hint}
        className={`min-h-[48px] rounded-lg border bg-paper-50 px-4 py-3 text-base text-ink-900 ${
          error ? 'border-semantic-danger' : 'border-paper-400'
        }`}
      />
      {error ? (
        <StyledText
          variant="medium"
          accessibilityLiveRegion="polite"
          className="mt-1.5 text-caption text-semantic-danger"
        >
          {error}
        </StyledText>
      ) : (
        <StyledText variant="regular" className="mt-1.5 text-caption text-ink-500">
          {hint}
        </StyledText>
      )}
    </View>
  );
}
