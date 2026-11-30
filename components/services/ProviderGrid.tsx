import { StyledText } from '@/components/elements';
import { Pressable, View } from 'react-native';
import { ProviderLogo } from './ProviderLogo';

export interface ProviderOption {
  /** Key stored in the database, or a screen-local key such as 'other'. */
  id: string;
  label: string;
  /** Provider key used to draw the logo; omit for a generic icon tile. */
  logoId?: string;
}

interface ProviderGridProps {
  options: ProviderOption[];
  selectedId: string | null;
  onSelect: (option: ProviderOption) => void;
  fallback?: 'bank' | 'mobile';
}

/** Three-column grid of logo tiles. One tile can be selected. */
export function ProviderGrid({
  options,
  selectedId,
  onSelect,
  fallback = 'bank',
}: ProviderGridProps) {
  return (
    <View className="flex-row flex-wrap -mx-1">
      {options.map((option) => {
        const selected = option.id === selectedId;
        return (
          <View key={option.id} className="w-1/3 p-1">
            <Pressable
              onPress={() => onSelect(option)}
              accessibilityRole="radio"
              accessibilityLabel={option.label}
              accessibilityState={{ checked: selected }}
              style={{ minHeight: 96 }}
              className={`items-center justify-center rounded-xl border px-1 py-2 active:opacity-70 ${
                selected
                  ? 'border-persimmon-600 bg-paper-50'
                  : 'border-paper-300 bg-paper-50'
              }`}
            >
              <ProviderLogo id={option.logoId} size="md" fallback={fallback} />
              <StyledText
                variant={selected ? 'extrabold' : 'semibold'}
                numberOfLines={2}
                className={`text-xs text-center mt-2 ${selected ? 'text-persimmon-700' : 'text-ink-700'}`}
              >
                {option.label}
              </StyledText>
            </Pressable>
          </View>
        );
      })}
    </View>
  );
}
