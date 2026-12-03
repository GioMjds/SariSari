import React, { memo } from 'react';
import { Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { ActivityRow } from '@/components/activity';
import { StyledText } from '@/components/elements';
import type { ActivityItem } from '@/types/activity.types';
import { DashboardSection } from './DashboardSection';
import { HOME_ACTIVITY_LIMIT } from './home-state';

export interface DashboardRecentActivityProps {
  items: ActivityItem[];
  /** True when the feed failed to load, so an empty list is not read as "nothing happened". */
  isError?: boolean;
  onRetry?: () => void;
  onOpenItem: (item: ActivityItem) => void;
  onSeeAll?: () => void;
}

export const DashboardRecentActivity = memo(function DashboardRecentActivity({
  items,
  isError = false,
  onRetry,
  onOpenItem,
  onSeeAll,
}: DashboardRecentActivityProps) {
  const { t } = useTranslation();

  if (items.length === 0 && !isError) return null;

  const shown = items.slice(0, HOME_ACTIVITY_LIMIT);

  return (
    <DashboardSection
      testID="recent-activity"
      title={t('common:dashboard.recentActivity.title')}
      actionLabel={onSeeAll ? t('common:dashboard.recentActivity.seeAll') : undefined}
      onAction={onSeeAll}
    >
      {shown.length === 0 ? (
        <Pressable
          onPress={onRetry}
          accessibilityRole="button"
          accessibilityLabel={`${t('common:dashboard.recentActivity.error')} ${t('common:dashboard.recentActivity.retry')}`}
          className="px-4 py-3 min-h-[60px] justify-center active:bg-paper-100"
        >
          <StyledText variant="semibold" className="text-sm text-ink-900">
            {t('common:dashboard.recentActivity.error')}
          </StyledText>
          <StyledText variant="semibold" className="text-sm text-persimmon-700 mt-0.5">
            {t('common:dashboard.recentActivity.retry')}
          </StyledText>
        </Pressable>
      ) : (
        <View>
          {shown.map((item, index) => (
            <ActivityRow
              key={item.key}
              item={item}
              isLast={index === shown.length - 1}
              onPress={onOpenItem}
            />
          ))}
        </View>
      )}
    </DashboardSection>
  );
});
