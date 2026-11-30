import { FontAwesome } from '@expo/vector-icons';
import { TouchableOpacity, View } from 'react-native';
import { StyledText } from '@/components/elements';

interface EditDangerZoneProps {
  onDelete: () => void;
  label?: string;
  /** When set, the button is disabled and this explains why. */
  blockedReason?: string | undefined;
}

/**
 * EditDangerZone — the destructive "Delete Product" tile, isolated
 * under a "DANGER ZONE" eyebrow so it's visually separate from the
 * primary Save / Cancel flow.
 */
export function EditDangerZone({
  onDelete,
  label = 'Delete product',
  blockedReason,
}: EditDangerZoneProps) {
  const blocked = !!blockedReason;
  return (
    <View className="border-t border-dashed border-paper-400 pt-4">
      <TouchableOpacity
        onPress={onDelete}
        disabled={blocked}
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityHint={blockedReason ?? 'Asks for confirmation before deleting'}
        accessibilityState={{ disabled: blocked }}
        className={`press-scale min-h-[52px] rounded-xl border flex-row items-center justify-center ${
          blocked
            ? 'border-paper-300 bg-paper-100'
            : 'border-semantic-danger-100 bg-semantic-danger-50'
        }`}
      >
        <FontAwesome
          name={blocked ? 'lock' : 'trash'}
          size={16}
          color={blocked ? '#564E45' : '#C13030'}
          style={{ marginRight: 8 }}
        />
        <StyledText
          variant="semibold"
          className={`text-base ${blocked ? 'text-ink-500' : 'text-semantic-danger'}`}
        >
          {label}
        </StyledText>
      </TouchableOpacity>
      {blocked ? (
        <StyledText variant="regular" className="text-ink-500 text-xs text-center mt-2 px-2">
          {blockedReason}
        </StyledText>
      ) : null}
    </View>
  );
}
