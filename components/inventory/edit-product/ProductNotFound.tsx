import { FontAwesome } from '@expo/vector-icons';
import { Pressable } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StyledText } from '@/components/elements';

interface ProductNotFoundProps {
  onBack: () => void;
  title?: string;
  body?: string;
  backLabel?: string;
}

/**
 * ProductNotFound — empty branch shown when the product query
 * resolves to `undefined`. Replaces the original screen's
 * inline not-found view.
 */
export function ProductNotFound({
  onBack,
  title = 'Product Not Found',
  body = 'This product may have been deleted from another device.',
  backLabel = 'Go Back',
}: ProductNotFoundProps) {
  return (
    <SafeAreaView className="flex-1 bg-background items-center justify-center px-8">
      <FontAwesome
        name="exclamation-circle"
        size={64}
        color="#C13030"
        style={{ opacity: 0.5 }}
      />
      <StyledText
        variant="extrabold"
        className="text-ink-900 text-xl mt-4 text-center"
      >
        {title}
      </StyledText>
      <StyledText
        variant="regular"
        className="text-ink-500 text-sm mt-2 text-center"
      >
        {body}
      </StyledText>
      <Pressable
        onPress={onBack}
        accessibilityRole="button"
        accessibilityLabel={backLabel}
        className="press-scale mt-6 bg-persimmon-500 rounded-pill px-6 py-3 shadow-persimmon-glow"
      >
        <StyledText variant="extrabold" className="text-paper-50 text-sm">
          {backLabel}
        </StyledText>
      </Pressable>
    </SafeAreaView>
  );
}