import { withProf } from '@/utils/perf';
import { useCallback, useMemo, useState } from 'react';
import { View } from 'react-native';
import {
  SafeAreaView,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';
import { endOfDay, startOfDay, subDays } from 'date-fns';
import * as Haptics from 'expo-haptics';
import { Href, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { StyledText } from '@/components/elements';
import { SariMascot } from '@/components/mascot';
import { MoneyText, RefreshableFlatList } from '@/components/ui';
import {
  LoadErrorState,
  RefreshFailedBanner,
} from '@/components/receiving/ListStates';
import { COLUMN, ScreenHeader } from '@/components/receiving/ScreenHeader';
import { SegmentedTabs } from '@/components/receiving/SegmentedTabs';
import {
  FullSupplierRow,
  ShortageRowSkeleton,
  ShortSupplierRow,
  Stat,
} from '@/components/receiving/ShortageSupplierRow';
import {
  buildShortageItems,
  summarizeShortage,
  type ShortageListItem,
} from '@/components/receiving/shortageReport';
import {
  useDeliveryShortageReport,
  useSupplierShortageLines,
} from '@/hooks/useDeliveryReceipts';

type RangeKey = '30' | '90' | 'all';

const RANGES: { key: RangeKey; labelKey: string; days: number | null }[] = [
  { key: '30', labelKey: 'range30', days: 30 },
  { key: '90', labelKey: 'range90', days: 90 },
  { key: 'all', labelKey: 'rangeAll', days: null },
];

/**
 * committed_at is a full ISO timestamp, so both bounds are full ISO
 * timestamps: since is the start of the first day, until the end of today.
 * A date-only until would sort before same-day timestamps and drop today.
 */
const rangeBounds = (
  days: number | null,
): { since?: string; until?: string } => {
  if (days === null) return {};
  const now = new Date();
  return {
    since: startOfDay(subDays(now, days - 1)).toISOString(),
    until: endOfDay(now).toISOString(),
  };
};

function SupplierShortagesScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { t } = useTranslation('receiving');
  const [rangeKey, setRangeKey] = useState<RangeKey>('30');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  // Computed once per selection so the query key stays stable.
  const range = useMemo(
    () => rangeBounds(RANGES.find((r) => r.key === rangeKey)?.days ?? null),
    [rangeKey],
  );

  const { data, isLoading, isError, refetch } = useDeliveryShortageReport(range);
  const evidence = useSupplierShortageLines(expandedId, range);
  const items = useMemo(() => buildShortageItems(data ?? []), [data]);
  const summary = useMemo(() => summarizeShortage(data ?? []), [data]);
  const hasShort = summary.shortSuppliers > 0;

  const rangeItems = RANGES.map((r) => ({ key: r.key, label: t(r.labelKey) }));

  const toggleExpanded = useCallback((supplierId: string) => {
    Haptics.selectionAsync().catch(() => {});
    setExpandedId((prev) => (prev === supplierId ? null : supplierId));
  }, []);

  const openReceipt = useCallback(
    (receiptId: number) => {
      Haptics.selectionAsync().catch(() => {});
      router.push(`/(edit-forms)/delivery-receipt/${receiptId}` as Href);
    },
    [router],
  );

  const retry = useCallback(() => {
    void refetch();
  }, [refetch]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await refetch();
    } finally {
      setRefreshing(false);
    }
  }, [refetch]);

  const renderItem = ({ item }: { item: ShortageListItem }) => {
    if (item.type === 'heading') {
      return (
        <View
          accessibilityRole="header"
          className="flex-row items-center justify-between pt-3 pb-2"
        >
          <StyledText variant="extrabold" className="text-sm text-ink-800">
            {t('reportFull')}
          </StyledText>
          <StyledText
            variant="medium"
            className="text-xs text-ink-600"
            style={{ fontVariant: ['tabular-nums'] }}
          >
            {item.count}
          </StyledText>
        </View>
      );
    }
    if (item.type === 'full') return <FullSupplierRow row={item.row} />;
    const id = item.row.supplierId;
    return (
      <ShortSupplierRow
        row={item.row}
        expanded={expandedId === id}
        onToggle={() => toggleExpanded(id)}
        evidence={evidence.data}
        isLoading={evidence.isLoading}
        isError={evidence.isError}
        onRetry={() => void evidence.refetch()}
        onOpenReceipt={openReceipt}
      />
    );
  };

  const listHeader =
    (data ?? []).length > 0 ? (
      <View>
        {isError ? <RefreshFailedBanner onRetry={retry} /> : null}
        <View className="bg-paper-50 rounded-2xl border border-ink-100 p-4 mb-4">
          <View className="flex-row items-center">
            <View className="flex-1 mr-2">
              <StyledText variant="semibold" className="text-xs text-ink-600">
                {t('reportShortageValue')}
              </StyledText>
              <MoneyText
                value={summary.value}
                size="xl"
                variant={hasShort ? 'danger' : 'default'}
                className="mt-0.5"
                numberOfLines={1}
              />
              <StyledText
                variant="medium"
                className="text-sm text-ink-800 mt-1 leading-snug"
              >
                {hasShort
                  ? t('sariShort', { count: summary.shortSuppliers })
                  : t('sariAllFull')}
              </StyledText>
            </View>
            <SariMascot
              state={hasShort ? 'low-stock' : 'default'}
              size={72}
              animated={false}
            />
          </View>
          <View className="flex-row justify-between bg-paper-100 rounded-xl p-3 mt-3">
            <Stat
              label={t('reportSuppliersShort')}
              value={`${summary.shortSuppliers} / ${summary.suppliers}`}
            />
            <Stat
              label={t('reportShortLines')}
              value={`${summary.shortLines} / ${summary.lines}`}
            />
            <Stat
              label={t('reportRate')}
              value={`${Math.round(summary.rate * 100)}%`}
              alignEnd
            />
          </View>
        </View>
      </View>
    ) : isError ? (
      <RefreshFailedBanner onRetry={retry} />
    ) : null;

  const listEmpty = (
    <View className="bg-paper-50 p-8 rounded-2xl border border-dashed border-ink-200 items-center justify-center my-6">
      <SariMascot state="empty" size={130} />
      <StyledText
        variant="semibold"
        className="text-ink-800 text-sm text-center mt-2"
      >
        {t('sariEmpty')}
      </StyledText>
      <StyledText
        variant="regular"
        className="text-ink-600 text-sm text-center px-2 mt-1 leading-relaxed"
      >
        {t('reportEmpty')}
      </StyledText>
    </View>
  );

  const failedFirstLoad = isError && !data;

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
          <ShortageRowSkeleton />
          <ShortageRowSkeleton />
          <ShortageRowSkeleton />
        </View>
      );
    }
    if (failedFirstLoad) return <LoadErrorState onRetry={retry} />;
    return (
      <RefreshableFlatList<ShortageListItem>
        data={items}
        keyExtractor={(item) => item.key}
        renderItem={renderItem}
        extraData={{ expandedId, evidence: evidence.data, status: evidence.status }}
        isRefreshing={refreshing}
        onRefresh={onRefresh}
        ListHeaderComponent={listHeader}
        ListEmptyComponent={listEmpty}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          COLUMN,
          {
            paddingHorizontal: 16,
            paddingTop: 4,
            paddingBottom: insets.bottom + 32,
          },
        ]}
      />
    );
  };

  return (
    <SafeAreaView className="flex-1 bg-background" edges={['top']}>
      <ScreenHeader title={t('reportTitle')} />

      {/* Period picker stays pinned so changing it never needs a scroll back up. */}
      <View className="px-4 pb-3" style={COLUMN}>
        <SegmentedTabs
          items={rangeItems}
          value={rangeKey}
          onChange={(key) => {
            setRangeKey(key);
            setExpandedId(null);
          }}
        />
      </View>

      <View className="flex-1">{renderBody()}</View>
    </SafeAreaView>
  );
}

export default withProf(SupplierShortagesScreen, 'reports/supplier-shortages');
