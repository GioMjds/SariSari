import { memo } from 'react';
import { ScrollView } from 'react-native';
import * as Haptics from 'expo-haptics';
import { useTranslation } from 'react-i18next';
import { Chip } from '@/components/inventory/ledger';
import type { ActivityFilter } from '@/types/activity.types';
import { ACTIVITY_FILTERS } from './activityMeta';

interface ActivityFilterBarProps {
  filter: ActivityFilter;
  onChange: (filter: ActivityFilter) => void;
}

const CONTENT = { gap: 8, paddingVertical: 2, paddingHorizontal: 16 } as const;

export const ActivityFilterBar = memo(function ActivityFilterBar({
  filter,
  onChange,
}: ActivityFilterBarProps) {
  const { t } = useTranslation('common');

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={CONTENT}
      className="pb-2 grow-0"
    >
      {ACTIVITY_FILTERS.map(({ key, labelKey }) => {
        const label = t(`dashboard.recentActivity.${labelKey}`);
        return (
          <Chip
            key={key}
            label={label}
            active={filter === key}
            accessibilityLabel={label}
            onPress={() => {
              Haptics.selectionAsync().catch(() => {});
              onChange(key);
            }}
          />
        );
      })}
    </ScrollView>
  );
});
