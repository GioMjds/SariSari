import { memo, useCallback } from 'react';
import { ScrollView, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { useTranslation } from 'react-i18next';
import { Chip } from '@/components/inventory/ledger';
import { SearchBar } from '@/components/ui';
import type { CorrectionCounts, CorrectionFilter } from './correctionsFilter';

interface CorrectionsControlsProps {
  query: string;
  onQueryChange: (q: string) => void;
  filter: CorrectionFilter;
  onFilterChange: (f: CorrectionFilter) => void;
  counts: CorrectionCounts;
}

// Side padding sits inside the scroll area so chips slide to the screen edge, not the inset.
const CHIP_CONTENT = { gap: 8, paddingVertical: 2, paddingHorizontal: 16 } as const;

const FILTERS: { key: CorrectionFilter; labelKey: string }[] = [
  { key: 'all', labelKey: 'filter_all' },
  { key: 'void', labelKey: 'filter_voids' },
  { key: 'refund', labelKey: 'filter_refunds' },
  { key: 'price_correction', labelKey: 'filter_price_corrections' },
];

/** Pinned above the list so typing never re-renders list rows. */
export const CorrectionsControls = memo(function CorrectionsControls({
  query,
  onQueryChange,
  filter,
  onFilterChange,
  counts,
}: CorrectionsControlsProps) {
  const { t } = useTranslation('corrections');

  const select = useCallback(
    (f: CorrectionFilter) => {
      Haptics.selectionAsync().catch(() => {});
      onFilterChange(f);
    },
    [onFilterChange],
  );

  return (
    <View className="pb-2 gap-3">
      <View className="px-4">
        <SearchBar
          compact
          value={query}
          onChange={onQueryChange}
          debounceMs={200}
          maxLength={80}
          placeholder={t('search_placeholder')}
          accessibilityLabel={t('a11y_search')}
          clearAccessibilityLabel={t('a11y_clear_search')}
          autoCorrect={false}
          autoCapitalize="none"
        />
      </View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={CHIP_CONTENT}
      >
        {FILTERS.map(({ key, labelKey }) => {
          const label = t(labelKey);
          return (
            <Chip
              key={key}
              label={label}
              count={counts[key]}
              active={filter === key}
              onPress={() => select(key)}
              accessibilityLabel={t('a11y_filter', {
                label,
                count: counts[key],
              })}
            />
          );
        })}
      </ScrollView>
    </View>
  );
});
