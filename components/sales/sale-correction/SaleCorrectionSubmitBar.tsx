import { StyledText } from '@/components/elements';
import { formatPesos } from '@/lib/money';
import { ICON_COLOR } from '@/lib/theme';
import { FontAwesome } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Pressable, View } from 'react-native';
import type { CorrectionUiMode } from './correctionImpact';

interface SaleCorrectionSubmitBarProps {
  mode: CorrectionUiMode;
  amount: number;
  /** Replaces the default amount label, e.g. an idle instruction. */
  label?: string | undefined;
  isPending: boolean;
  /** True while the sale is still loading. */
  disabled: boolean;
  error?: string | undefined;
  onPress: () => void;
}

const FILL = {
  void: 'bg-semantic-danger',
  refund: 'bg-persimmon-600',
  price: 'bg-cinnamon-600',
} as const;

// The one primary action. The label carries the amount; a save error shows right above it so it is never off-screen.
export function SaleCorrectionSubmitBar({
  mode,
  amount,
  label: labelOverride,
  isPending,
  disabled,
  error,
  onPress,
}: SaleCorrectionSubmitBarProps) {
  const { t } = useTranslation('corrections');
  const inactive = disabled || isPending;
  const label = isPending
    ? t('sc_cta_saving')
    : (labelOverride ?? t(mode === 'void' ? 'sc_cta_void' : 'sc_cta_refund', {
        amount: formatPesos(amount),
      }));

  return (
    <View className="gap-2">
      {error ? (
        <View
          accessibilityRole="alert"
          className="flex-row items-start gap-2 p-3 rounded-xl bg-semantic-danger-50 border border-semantic-danger-100"
        >
          <FontAwesome name="exclamation-circle" size={14} color={ICON_COLOR.danger} style={{ marginTop: 2 }} />
          <StyledText variant="medium" className="text-ink-900 text-sm flex-1">
            {error}
          </StyledText>
        </View>
      ) : null}
      <Pressable
        onPress={onPress}
        disabled={inactive}
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ disabled: inactive, busy: isPending }}
        className={`min-h-[56px] rounded-xl flex-row items-center justify-center px-4 ${
          disabled && !isPending ? 'bg-paper-200 border border-ink-200' : FILL[mode]
        } ${isPending ? 'opacity-80' : 'active:opacity-90'}`}
        style={({ pressed }) => ({
          transform: [{ scale: !inactive && pressed ? 0.98 : 1 }],
        })}
      >
        {isPending ? (
          <ActivityIndicator size="small" color={ICON_COLOR.paper} />
        ) : (
          <FontAwesome
            name={mode === 'void' ? 'ban' : mode === 'refund' ? 'undo' : 'check'}
            size={16}
            color={disabled ? ICON_COLOR.inkMuted : ICON_COLOR.paper}
          />
        )}
        <StyledText
          variant="extrabold"
          numberOfLines={1}
          className={`text-base ml-2 shrink ${disabled && !isPending ? 'text-ink-700' : 'text-paper-50'}`}
          style={{ fontVariant: ['tabular-nums'] }}
        >
          {label}
        </StyledText>
      </Pressable>
    </View>
  );
}
