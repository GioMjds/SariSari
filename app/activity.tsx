import { useCallback, useEffect, useMemo, useState } from 'react';
import { AccessibilityInfo, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import {
  ActivityEmpty,
  ActivityFilterBar,
  ActivityRow,
  activityHref,
} from '@/components/activity';
import { COLUMN, ScreenHeader } from '@/components/receiving/ScreenHeader';
import { RefreshableFlatList } from '@/components/ui';
import { ListFooterStatus } from '@/components/ui/ListFooterStatus';
import { useActivityFeed } from '@/hooks/useActivity';
import type { ActivityFilter, ActivityItem } from '@/types/activity.types';
import { withProf } from '@/utils/perf';

const PAGE = 30;
const keyExtractor = (item: ActivityItem) => item.key;

function ActivityScreen() {
  const router = useRouter();
  const { t } = useTranslation('common');
  const insets = useSafeAreaInsets();
  const [filter, setFilter] = useState<ActivityFilter>('all');
  const [refreshing, setRefreshing] = useState(false);
  const {
    data,
    fetchNextPage,
    hasNextPage,
    isFetching,
    isFetchingNextPage,
    isFetchNextPageError,
    isError,
    refetch,
  } = useActivityFeed(filter, PAGE);

  const items = useMemo(() => data?.pages.flat() ?? [], [data]);
  const settled = !isFetching && !isFetchingNextPage;

  // Tell screen-reader users what the filter produced; the list change itself is silent.
  useEffect(() => {
    if (settled && !isError) {
      AccessibilityInfo.announceForAccessibility(
        t('dashboard.recentActivity.results', { count: items.length }),
      );
    }
  }, [filter, settled, isError, items.length, t]);

  const showAll = useCallback(() => setFilter('all'), []);

  const loadMore = useCallback(() => {
    if (hasNextPage && !isFetchingNextPage) fetchNextPage();
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await refetch();
    } finally {
      setRefreshing(false);
    }
  }, [refetch]);

  const retry = useCallback(() => {
    refetch();
  }, [refetch]);

  const open = useCallback(
    (item: ActivityItem) => router.push(activityHref(item)),
    [router],
  );

  const renderItem = useCallback(
    ({ item, index }: { item: ActivityItem; index: number }) => (
      <ActivityRow item={item} isLast={index === items.length - 1} onPress={open} />
    ),
    [open, items.length],
  );

  const listContent = useMemo(
    () => [COLUMN, { paddingHorizontal: 16, paddingBottom: insets.bottom + 32 }],
    [insets.bottom],
  );

  const emptyStatus = isError ? 'error' : filter === 'all' ? 'empty' : 'filtered';

  return (
    <SafeAreaView className="flex-1 bg-background" edges={['top']}>
      <ScreenHeader title={t('dashboard.recentActivity.title')} />
      <View style={COLUMN}>
        <ActivityFilterBar filter={filter} onChange={setFilter} />
      </View>
      <RefreshableFlatList<ActivityItem>
        data={items}
        keyExtractor={keyExtractor}
        renderItem={renderItem}
        contentContainerStyle={listContent}
        ListEmptyComponent={
          // While the first page loads there is nothing to claim yet.
          isFetching ? null : (
            <ActivityEmpty status={emptyStatus} onRetry={retry} onShowAll={showAll} />
          )
        }
        ListFooterComponent={
          <ListFooterStatus
            itemCount={items.length}
            hasNextPage={hasNextPage}
            isFetchingNextPage={isFetchingNextPage}
            isFetchNextPageError={isFetchNextPageError}
            onRetry={loadMore}
            endLabel={t('dashboard.recentActivity.endOfList')}
            retryLabel={t('dashboard.recentActivity.retry')}
            loadingLabel={t('dashboard.recentActivity.loading')}
          />
        }
        onEndReached={loadMore}
        onEndReachedThreshold={0.4}
        isRefreshing={refreshing}
        onRefresh={refresh}
        initialNumToRender={10}
        windowSize={7}
      />
    </SafeAreaView>
  );
}

export default withProf(ActivityScreen, 'activity');
