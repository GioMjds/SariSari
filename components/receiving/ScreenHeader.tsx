import { Pressable, View, type ViewStyle } from 'react-native';
import { FontAwesome } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { StyledText } from '@/components/elements';
import { ICON } from './iconColors';

// Keeps rows readable on tablets instead of stretching edge to edge.
export const COLUMN: ViewStyle = {
  width: '100%',
  maxWidth: 640,
  alignSelf: 'center',
};

/** Back button and centered title shared by the receiving screens. */
export function ScreenHeader({ title }: { title: string }) {
  const router = useRouter();
  const { t } = useTranslation('receiving');

  return (
    <View className="px-4 pt-3 pb-2 bg-background z-10" style={COLUMN}>
      <View className="bg-paper-50 rounded-2xl shadow-paper border border-ink-100 px-4 py-3 flex-row items-center justify-between">
        <Pressable
          onPress={() => {
            Haptics.selectionAsync().catch(() => {});
            router.back();
          }}
          hitSlop={{ top: 16, bottom: 16, left: 20, right: 8 }}
          accessibilityRole="button"
          accessibilityLabel={t('goBack')}
          className="press-scale w-10 h-10 items-center justify-center rounded-full bg-paper-100 border border-ink-100 active:opacity-70"
        >
          <FontAwesome name="arrow-left" size={16} color={ICON.ink900} />
        </Pressable>

        <View className="flex-1 px-3 items-center">
          <StyledText
            variant="extrabold"
            accessibilityRole="header"
            numberOfLines={1}
            className="text-ink-900 text-h2 font-stack-sans-bold"
          >
            {title}
          </StyledText>
        </View>

        <View className="w-10 h-10" />
      </View>
    </View>
  );
}
