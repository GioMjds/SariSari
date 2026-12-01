import { useCallback, useDeferredValue, useMemo, useState } from 'react';
import { View } from 'react-native';
import {
  SafeAreaView,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { Href, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import {
  CorrectionCard,
  CorrectionCardSkeleton,
  CorrectionsControls,
  CorrectionsEmpty,
  CorrectionsLoadError,
  CorrectionsRefreshFailed,
  CorrectionsSummary,
  buildSearchIndex,
  countByKind,
  filterCorrections,
  sumVolume,
  useReasonLabel,
  type CorrectionFilter,
} from '@/components/corrections';
import { COLUMN, ScreenHeader } from '@/components/receiving/ScreenHeader';
import { RefreshableFlatList } from '@/components/ui';
import { ListFooterStatus } from '@/components/ui/ListFooterStatus';
import { useCorrectionsReport } from '@/hooks/useCorrections';
import type { SaleCorrectionReportRow } from '@/types/corrections.types';
import { withProf } from '@/utils/perf';

const keyExtractor = (item: SaleCorrectionReportRow) => String(item.id);

function CorrectionsReportScreen() {
  const router = useRouter();
  const { t } = useTranslation('corrections');
  const insets = useSafeAreaInsets();
  const reasonLabel = useReasonLabel();

  const [filter, setFilter] = useState<CorrectionFilter>('all');
  const [query, setQuery] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const deferredQuery = useDeferredValue(query);

  const {
    data,
    fetchNextPage,
    hasNextPage,
    isLoading,
    isFetchingNextPage,
    isFetchNextPageError,
    isError,
    isRefetchError,
    refetch,
  } = useCorrectionsReport({ limit: 50 });

  const rows = useMemo(
    () => data?.pages.flatMap((p) => p.items) ?? [],
    [data],
  );
  const counts = useMemo(() => countByKind(rows), [rows]);
  const index = useMemo(
    () => buildSearchIndex(rows, reasonLabel),
    [rows, reasonLabel],
  );
  const filtered = useMemo(
    () => filterCorrections(rows, filter, deferredQuery, index),
    [rows, filter, deferredQuery, index],
  );
  const volume = useMemo(() => sumVolume(filtered), [filtered]);

  const listContent = useMemo(
    () => [
      COLUMN,
      { paddingHorizontal: 16, paddingTop: 4, paddingBottom: insets.bottom + 32 },
    ],
    [insets.bottom],
  );

  const handleCardPress = useCallback(
    (saleId: number) => {
      Haptics.selectionAsync().catch(() => {});
      router.push(`/(edit-forms)/sale-details/${saleId}` as Href);
    },
    [router],
  );

  const handleClear = useCallback(() => {
    Haptics.selectionAsync().catch(() => {});
    setQuery('');
    setFilter('all');
  }, []);

  const handleRefresh = useCallback(async () => {
    if (refreshing) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    setRefreshing(true);
    try {
      await refetch();
    } finally {
      setRefreshing(false);
    }
  }, [refetch, refreshing]);

  const handleLoadMore = useCallback(() => {
    if (hasNextPage && !isFetchingNextPage) fetchNextPage();
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  const renderItem = useCallback(
    ({ item }: { item: SaleCorrectionReportRow }) => (
      <CorrectionCard item={item} onPress={handleCardPress} />
    ),
    [handleCardPress],
  );

  const retry = useCallback(() => {
    refetch();
  }, [refetch]);

  const header = useMemo(
    () => (
      <>
        {isRefetchError ? <CorrectionsRefreshFailed onRetry={retry} /> : null}
        {filtered.length > 0 ? (
          <CorrectionsSummary
            shown={filtered.length}
            total={rows.length}
            volume={volume}
            hasMore={Boolean(hasNextPage)}
          />
        ) : null}
      </>
    ),
    [isRefetchError, retry, filtered.length, rows.length, volume, hasNextPage],
  );

  const empty = useMemo(
    () => (
      <CorrectionsEmpty
        filtered={rows.length > 0}
        hasMore={Boolean(hasNextPage)}
        isLoadingMore={isFetchingNextPage}
        onClear={handleClear}
        onLoadMore={handleLoadMore}
      />
    ),
    [rows.length, hasNextPage, isFetchingNextPage, handleClear, handleLoadMore],
  );

  const footer = useMemo(
    () => (
      <ListFooterStatus
        itemCount={filtered.length}
        hasNextPage={hasNextPage}
        isFetchingNextPage={isFetchingNextPage}
        isFetchNextPageError={isFetchNextPageError}
        onRetry={handleLoadMore}
        endLabel={t('end_of_log')}
        retryLabel={t('footer_retry')}
        loadingLabel={t('footer_loading')}
      />
    ),
    [
      filtered.length,
      hasNextPage,
      isFetchingNextPage,
      isFetchNextPageError,
      handleLoadMore,
      t,
    ],
  );

  return (
    <SafeAreaView className="flex-1 bg-background" edges={['top']}>
      <ScreenHeader title={t('report_title')} />

      {isLoading ? (
        <View
          className="px-4 pt-1"
          style={COLUMN}
          accessibilityRole="progressbar"
          accessibilityLabel={t('sari_loading')}
        >
          <CorrectionCardSkeleton />
          <CorrectionCardSkeleton />
          <CorrectionCardSkeleton />
          <CorrectionCardSkeleton />
        </View>
      ) : isError && !data ? (
        <CorrectionsLoadError onRetry={retry} />
      ) : (
        <>
          <View style={COLUMN}>
            <CorrectionsControls
              query={query}
              onQueryChange={setQuery}
              filter={filter}
              onFilterChange={setFilter}
              counts={counts}
            />
          </View>
          <RefreshableFlatList<SaleCorrectionReportRow>
            data={filtered}
            keyExtractor={keyExtractor}
            renderItem={renderItem}
            contentContainerStyle={listContent}
            ListHeaderComponent={header}
            ListEmptyComponent={empty}
            ListFooterComponent={footer}
            onEndReached={handleLoadMore}
            onEndReachedThreshold={0.4}
            isRefreshing={refreshing}
            onRefresh={handleRefresh}
            initialNumToRender={8}
            maxToRenderPerBatch={8}
            windowSize={7}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
          />
        </>
      )}
    </SafeAreaView>
  );
}

export default withProf(CorrectionsReportScreen, 'reports/corrections');
