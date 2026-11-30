import { StyledText } from '@/components/elements';
import { ICON_COLOR } from '@/lib/theme';
import { FontAwesome } from '@expo/vector-icons';
import { Pressable, View } from 'react-native';

interface SaleDetailsNotFoundProps {
  /** True when the read failed, so the action retries; otherwise the sale is gone and the action goes back. */
  isError: boolean;
  onRetry: () => void;
  onBack: () => void;
}

export function SaleDetailsNotFound({ isError, onRetry, onBack }: SaleDetailsNotFoundProps) {
  return (
    <View className="flex-1 items-center justify-center px-8">
      <View className="w-16 h-16 rounded-full bg-paper-100 border border-paper-300 items-center justify-center">
        <FontAwesome name="file-text-o" size={24} color={ICON_COLOR.inkMuted} />
      </View>
      <StyledText variant="black" accessibilityRole="header" className="text-ink-900 text-xl mt-4 text-center">
        {isError ? "Couldn't load this resibo" : 'Resibo not found'}
      </StyledText>
      <StyledText variant="regular" className="text-ink-500 text-sm mt-1 text-center">
        {isError ? 'Something went wrong reading this sale. Try again.' : 'This sale may have been deleted.'}
      </StyledText>
      <Pressable
        onPress={isError ? onRetry : onBack}
        accessibilityRole="button"
        className="mt-6 min-h-12 px-6 rounded-xl bg-persimmon-600 items-center justify-center active:bg-persimmon-700"
      >
        <StyledText variant="extrabold" className="text-paper-50 text-base">
          {isError ? 'Try again' : 'Back to receipts'}
        </StyledText>
      </Pressable>
    </View>
  );
}
