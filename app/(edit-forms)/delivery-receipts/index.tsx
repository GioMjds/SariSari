import { withProf } from '@/utils/perf';
import { useCallback, useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { useKeyboardState } from 'react-native-keyboard-controller';
import Animated, { FadeInDown, FadeOutDown } from 'react-native-reanimated';
import {
  SafeAreaView,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';
import { FontAwesome } from '@expo/vector-icons';
import { startOfDay } from 'date-fns';
import * as Haptics from 'expo-haptics';
import { Href, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { StyledText } from '@/components/elements';
import { SariMascot } from '@/components/mascot';
import { RefreshableFlatList, SearchBar } from '@/components/ui';
import { DeliveryMonthCard } from '@/components/receiving/DeliveryMonthCard';
import {
  DeliveryReceiptRow,
  DeliveryReceiptRowSkeleton,
} from '@/components/receiving/DeliveryReceiptRow';
import { ICON } from '@/components/receiving/iconColors';
import {
  LoadErrorState,
  RefreshFailedBanner,
} from '@/components/receiving/ListStates';
import {
  buildSections,
  filterReceipts,
  partitionByStatus,
  summarizeMonth,
  type ReceiptListItem,
} from '@/components/receiving/receiptList';
import { COLUMN, ScreenHeader } from '@/components/receiving/ScreenHeader';
import { SegmentedTabs } from '@/components/receiving/SegmentedTabs';
import { useDeliveryReceipts } from '@/hooks/useDeliveryReceipts';
import type { DeliveryReceiptStatus } from '@/types/deliveries.types';

type Tabs = {
  status: DeliveryReceiptStatus;
  labelKey: string;
  emptyKey: string;
};

const TABS = [
  { status: 'draft', labelKey: 'tabDrafts', emptyKey: 'emptyDrafts' },
  { status: 'committed', labelKey: 'tabCommitted', emptyKey: 'emptyCommitted' },
  { status: 'voided', labelKey: 'tabVoided', emptyKey: 'emptyVoided' },
] satisfies Tabs[];

const tap = () => {
  Haptics.selectionAsync().catch(() => {});
};

function DeliveryReceiptsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { t, i18n } = useTranslation('receiving');
  const keyboardVisible = useKeyboardState((s) => s.isVisible);
  const [pickedStatus, setPickedStatus] =
    useState<DeliveryReceiptStatus | null>(null);
  const [query, setQuery] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  // shortcut: loads every receipt to count tabs, fine for a store's volume; page it past a few thousand.
  const { data, isLoading, isError, refetch } = useDeliveryReceipts();

  // Recomputes Today, Yesterday and this month once the calendar day changes.
  const dayStart = startOfDay(new Date()).getTime();
  const groups = useMemo(() => partitionByStatus(data ?? []), [data]);
  const month = useMemo(
    () => summarizeMonth(groups.committed, new Date(dayStart)),
    [groups, dayStart],
  );
  // Tab counts follow the search so matches in other tabs stay visible.
  const counts = useMemo(
    () =>
      Object.fromEntries(
        TABS.map((tab) => [
          tab.status,
          filterReceipts(groups[tab.status], query).length,
        ]),
      ) as Record<DeliveryReceiptStatus, number>,
    [groups, query],
  );
  const tabItems = TABS.map((tab) => ({
    key: tab.status,
    label: t(tab.labelKey),
    count: counts[tab.status],
    nudge: tab.status === 'draft',
    accessibilityLabel: `${t(tab.labelKey)}, ${t('deliveryCount', { count: counts[tab.status] })}`,
  }));

  // Open on unfinished drafts when any exist, otherwise on received history.
  const activeStatus =
    pickedStatus ?? (groups.draft.length > 0 ? 'draft' : 'committed');
  const activeTab = TABS.find((tab) => tab.status === activeStatus);
  const activeLabel = t(activeTab?.labelKey ?? 'tabDrafts');
  const tabReceipts = groups[activeStatus];
  const items = useMemo(
    () => buildSections(filterReceipts(tabReceipts, query), new Date(dayStart)),
    [tabReceipts, query, dayStart],
  );

  const openReceipt = useCallback(
    (id: number | 'new') => {
      tap();
      router.push(`/(edit-forms)/delivery-receipt/${id}` as Href);
    },
    [router],
  );

  const openShortages = useCallback(() => {
    tap();
    router.push('/reports/supplier-shortages' as Href);
  }, [router]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await refetch();
    } finally {
      setRefreshing(false);
    }
  }, [refetch]);

  const retry = useCallback(() => {
    void refetch();
  }, [refetch]);

  const renderItem = useCallback(
    ({ item }: { item: ReceiptListItem }) =>
      item.type === 'header' ? (
        <View
          accessibilityRole="header"
          className="flex-row items-center justify-between pt-2 pb-2"
        >
          <StyledText
            variant="extrabold"
            className="text-sm text-ink-800 flex-1 mr-2"
          >
            {item.bucket === 'today'
              ? t('today')
              : item.bucket === 'yesterday'
                ? t('yesterday')
                : item.date.toLocaleDateString(i18n.language, {
                    weekday: 'short',
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric',
                  })}
          </StyledText>
          <StyledText
            variant="medium"
            className="text-xs text-ink-600"
            style={{ fontVariant: ['tabular-nums'] }}
          >
            {t('deliveryCount', { count: item.count })}
          </StyledText>
        </View>
      ) : (
        <DeliveryReceiptRow receipt={item.receipt} onPress={openReceipt} />
      ),
    [openReceipt, t, i18n.language],
  );

  // Month summary scrolls away; during a search the results take its place.
  const listHeader = (
    <View>
      {isError ? <RefreshFailedBanner onRetry={retry} /> : null}
      {query ? null : (
        <DeliveryMonthCard summary={month} onOpenShortages={openShortages} />
      )}
    </View>
  );

  const listEmpty = query ? (
    <View className="items-center py-8 px-6">
      <SariMascot state="empty" size={104} />
      <StyledText
        variant="semibold"
        className="text-ink-700 text-sm text-center mt-3"
      >
        {t('searchEmpty', { tab: activeLabel, query: query.trim() })}
      </StyledText>
      <Pressable
        onPress={() => setQuery('')}
        accessibilityRole="button"
        style={{ minHeight: 48 }}
        className="mt-3 px-5 rounded-xl border border-ink-200 bg-paper-50 items-center justify-center active:bg-paper-100"
      >
        <StyledText variant="semibold" className="text-sm text-ink-800">
          {t('clearSearch')}
        </StyledText>
      </Pressable>
    </View>
  ) : (
    <View className="bg-paper-50 p-6 rounded-2xl border border-dashed border-ink-200 items-center">
      <SariMascot
        state={activeStatus === 'voided' ? 'default' : 'empty'}
        size={120}
      />
      <StyledText
        variant="regular"
        className="text-ink-600 text-sm text-center px-2 mt-2 leading-relaxed"
      >
        {t(activeTab?.emptyKey ?? 'emptyDrafts')}
      </StyledText>
    </View>
  );

  // A failed refetch keeps the last list; only a first load with no data gets the error screen.
  const failedFirstLoad = isError && !data;
  const ready = !isLoading && !failedFirstLoad;

  const renderBody = () => {
    if (isLoading) {
      return (
        <View
          className="px-4 pt-1"
          style={COLUMN}
          accessible
          accessibilityRole="progressbar"
          accessibilityLabel={t('loading')}
        >
          <DeliveryReceiptRowSkeleton />
          <DeliveryReceiptRowSkeleton />
          <DeliveryReceiptRowSkeleton />
        </View>
      );
    }
    if (failedFirstLoad) return <LoadErrorState onRetry={retry} />;
    return (
      <RefreshableFlatList<ReceiptListItem>
        data={items}
        keyExtractor={(item) => item.key}
        renderItem={renderItem}
        isRefreshing={refreshing}
        onRefresh={onRefresh}
        ListHeaderComponent={listHeader}
        ListEmptyComponent={listEmpty}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        automaticallyAdjustKeyboardInsets
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          COLUMN,
          { paddingHorizontal: 16, paddingTop: 4, paddingBottom: 24 },
        ]}
      />
    );
  };

  return (
    <SafeAreaView className="flex-1 bg-background" edges={['top']}>
      <ScreenHeader title={t('listTitle')} />

      {/* Tabs and search stay pinned so switching never needs a scroll back up. */}
      {ready ? (
        <View className="px-4 pb-2" style={COLUMN}>
          <SegmentedTabs
            items={tabItems}
            value={activeStatus}
            onChange={setPickedStatus}
          />
          {tabReceipts.length > 0 || query ? (
            <View className="mt-2">
              <SearchBar
                compact
                value={query}
                onChange={setQuery}
                placeholder={t('searchPlaceholder')}
                accessibilityLabel={t('searchLabel')}
                clearAccessibilityLabel={t('clearSearch')}
                autoCorrect={false}
                returnKeyType="search"
              />
            </View>
          ) : null}
        </View>
      ) : null}

      <View className="flex-1">{renderBody()}</View>

      {/* Bottom action bar, hidden while typing so results keep the room */}
      {keyboardVisible ? null : (
        // Slides with the keyboard's direction; Reanimated skips it under Reduce Motion.
        <Animated.View
          entering={FadeInDown.duration(200)}
          exiting={FadeOutDown.duration(140)}
        >
          <View
            className="px-4 pt-4 bg-paper-50 border-t border-ink-100 shadow-paper"
            style={{ paddingBottom: insets.bottom + 16 }}
          >
            <Pressable
              onPress={() => openReceipt('new')}
              accessibilityRole="button"
              accessibilityLabel={t('newDelivery')}
              style={[COLUMN, { minHeight: 52 }]}
              className="py-4 rounded-xl flex-row items-center justify-center gap-2 bg-persimmon-600 shadow-paper active:bg-persimmon-700"
            >
              <FontAwesome name="plus" size={14} color={ICON.paper50} />
              <StyledText
                variant="extrabold"
                className="text-base font-stack-sans-bold text-paper-50"
              >
                {t('newDelivery')}
              </StyledText>
            </Pressable>
          </View>
        </Animated.View>
      )}
    </SafeAreaView>
  );
}

export default withProf(DeliveryReceiptsScreen, 'delivery-receipts/index');
