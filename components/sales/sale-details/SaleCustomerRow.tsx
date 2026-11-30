import { StyledText } from '@/components/elements';
import { ICON_COLOR } from '@/lib/theme';
import { FontAwesome } from '@expo/vector-icons';
import { Pressable, View } from 'react-native';

interface SaleCustomerRowProps {
  name: string;
  isCredit: boolean;
  /** Omitted when the customer has no ledger to open. */
  onPress?: (() => void) | undefined;
}

// Buyer card; tappable into the utang ledger when the sale is linked to one.
export function SaleCustomerRow({ name, isCredit, onPress }: SaleCustomerRowProps) {
  const role = isCredit ? 'Bill to' : 'Sold to';

  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole={onPress ? 'button' : 'text'}
      accessibilityLabel={`${role} ${name}`}
      accessibilityHint={onPress ? 'Opens the utang ledger for this customer' : undefined}
      className="mx-5 mb-1 min-h-12 rounded-xl px-4 py-3 border border-dashed border-ink-200 bg-paper-100 flex-row items-center active:bg-paper-200"
    >
      <View className="flex-1">
        <StyledText variant="medium" className="text-sm text-ink-500">
          {role}
        </StyledText>
        <StyledText variant="extrabold" className="text-ink-900 text-lg">
          {name}
        </StyledText>
        {onPress && (
          <StyledText variant="medium" className="text-persimmon-700 text-xs mt-0.5">
            View utang ledger
          </StyledText>
        )}
      </View>
      {onPress && <FontAwesome name="chevron-right" size={12} color={ICON_COLOR.inkMuted} />}
    </Pressable>
  );
}
