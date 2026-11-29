import { Pressable, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { StyledText } from '@/components/elements';

export interface SegmentItem<K extends string> {
  key: K;
  label: string;
  /** Shown in a badge when set. */
  count?: number;
  /** Lights the badge while the tab is inactive and its count is above zero. */
  nudge?: boolean;
  accessibilityLabel?: string;
}

interface SegmentedTabsProps<K extends string> {
  items: SegmentItem<K>[];
  value: K;
  onChange: (key: K) => void;
}

/** Equal-width tab strip with optional count badges; one tab is always active. */
export function SegmentedTabs<K extends string>({
  items,
  value,
  onChange,
}: SegmentedTabsProps<K>) {
  return (
    <View
      accessibilityRole="tablist"
      className="flex-row bg-paper-100 rounded-xl p-1 border border-ink-100"
    >
      {items.map((item) => {
        const isActive = item.key === value;
        const hasCount = item.count !== undefined;
        const nudge = !!item.nudge && (item.count ?? 0) > 0 && !isActive;
        return (
          <Pressable
            key={item.key}
            onPress={() => {
              Haptics.selectionAsync().catch(() => {});
              onChange(item.key);
            }}
            accessibilityRole="tab"
            accessibilityState={{ selected: isActive }}
            accessibilityLabel={item.accessibilityLabel ?? item.label}
            style={{ minHeight: 48 }}
            className={`flex-1 flex-row items-center justify-center gap-1.5 px-1 rounded-lg ${
              isActive ? 'bg-ink-900' : 'active:bg-paper-200'
            }`}
          >
            <StyledText
              variant={isActive ? 'extrabold' : 'semibold'}
              maxFontSizeMultiplier={1.3}
              numberOfLines={1}
              className={`text-sm flex-shrink ${
                isActive ? 'text-paper-50' : 'text-ink-700'
              }`}
            >
              {item.label}
            </StyledText>
            {hasCount ? (
              <View
                className={`min-w-[20px] px-1.5 py-px rounded-full items-center ${
                  isActive
                    ? 'bg-paper-50'
                    : nudge
                      ? 'bg-persimmon-600'
                      : 'bg-paper-300'
                }`}
              >
                <StyledText
                  variant="extrabold"
                  maxFontSizeMultiplier={1.3}
                  className={`text-xs ${
                    isActive
                      ? 'text-ink-900'
                      : nudge
                        ? 'text-paper-50'
                        : 'text-ink-700'
                  }`}
                  style={{ fontVariant: ['tabular-nums'] }}
                >
                  {item.count}
                </StyledText>
              </View>
            ) : null}
          </Pressable>
        );
      })}
    </View>
  );
}
