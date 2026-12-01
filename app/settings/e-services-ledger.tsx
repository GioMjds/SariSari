import { withProf } from '@/utils/perf';
import { Href, useRouter } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FlatList, Pressable, View } from 'react-native';
import { format } from 'date-fns';
import { StyledText } from '@/components/elements';
import { useTabBarBottomOffset } from '@/components/layout';
import { MoreDetailHeader, goBackToMore } from '@/components/more';
import { SariMascot } from '@/components/mascot';
import { DateRangeSelector } from '@/components/reports';
import {
  errorMessage,
  signedPesos,
  TYPE_LABEL_KEY,
} from '@/components/services/eServicesFormat';
import { TransactionCard } from '@/components/services/TransactionCard';
import { TransactionDetailSheet } from '@/components/services/TransactionDetailSheet';
import { WalletChips } from '@/components/services/WalletChips';
import { SettingsSection } from '@/components/settings/SettingsPrimitives';
import { SearchBar, Skeleton } from '@/components/ui';
import {
  useDigitalServicesSummary,
  useDigitalTransactions,
  useVoidDigitalTransaction,
  useWallets,
} from '@/hooks/useDigitalServices';
import { formatPesos } from '@/lib/money';
import { useToastStore } from '@/stores';
import type {
  DigitalTransaction,
  DigitalTransactionType,
} from '@/types/digitalServices.types';
import { DateRangeType } from '@/types/reports.types';
import { Alert, getDateRangeFromType } from '@/utils';

/** A phone search looks through every date, so an old dispute is never hidden by the range. */
const ALL_START = '1970-01-01';
const ALL_END = '9999-12-31';

/** Keeps the list a readable column on tablets; self-center so FlatList wrappers still stretch. */
const CONTENT = 'w-full max-w-[560px] self-center';

const keyOf = (item: DigitalTransaction) => String(item.id);

function EServicesLedger() {
  const { t } = useTranslation('eServices');
  const bottomOffset = useTabBarBottomOffset();
  const addToast = useToastStore((state) => state.addToast);
  const router = useRouter();

  const [preset, setPreset] = useState<DateRangeType>('today');
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<DigitalTransaction | null>(null);

  const { startDate, endDate } = useMemo(() => {
    const range = getDateRangeFromType(preset);
    return {
      startDate: format(range.startDate, 'yyyy-MM-dd'),
      endDate: format(range.endDate, 'yyyy-MM-dd'),
    };
  }, [preset]);

  const query = search.trim();
  const walletsQuery = useWallets();
  const transactionsQuery = useDigitalTransactions(
    query ? ALL_START : startDate,
    query ? ALL_END : endDate,
    undefined,
    query,
  );
  const summaryQuery = useDigitalServicesSummary(startDate, endDate);
  const voidTransaction = useVoidDigitalTransaction();

  const wallets = walletsQuery.data ?? [];
  const transactions = transactionsQuery.data ?? [];
  const summary = summaryQuery.data;

  const handleVoid = (item: DigitalTransaction) => {
    Alert.alert(
      t('voidTitle'),
      t('voidBody', {
        type: t(TYPE_LABEL_KEY[item.transactionType]),
        amount: formatPesos(item.principalAmount),
      }),
      [
        { text: t('voidKeep'), style: 'cancel' },
        {
          text: t('voidConfirm'),
          style: 'destructive',
          onPress: () =>
            voidTransaction.mutate(item.id, {
              onSuccess: () => setSelected(null),
              onError: (e) =>
                addToast({
                  message: errorMessage(e, t, 'voidFailed'),
                  variant: 'danger',
                }),
            }),
        },
      ],
    );
  };

  const openNewWallet = () =>
    router.push('/settings/e-services-wallet-new' as Href);

  const openTransaction = (type: DigitalTransactionType) => {
    if (wallets.length === 0) {
      addToast({ message: t('addWalletFirst'), variant: 'danger' });
      openNewWallet();
      return;
    }
    router.push({
      pathname: '/settings/e-services-record',
      params: { type },
    } as unknown as Href);
  };

  const renderItem = useCallback(
    ({ item }: { item: DigitalTransaction }) => (
      <View className={`${CONTENT} px-5`}>
        <TransactionCard item={item} onPress={setSelected} />
      </View>
    ),
    [],
  );

  const isLoading = walletsQuery.isLoading || transactionsQuery.isLoading;
  const isError = walletsQuery.isError || transactionsQuery.isError;

  const header = (
    <View className={CONTENT}>
      <View className="px-5 mt-5">
        <SearchBar
          value={search}
          onChange={setSearch}
          placeholder={t('searchPlaceholder')}
          accessibilityLabel={t('searchLabel')}
          clearAccessibilityLabel={t('searchClear')}
          keyboardType="phone-pad"
          debounceMs={200}
        />
      </View>

      <View className="mt-4">
        <WalletChips wallets={wallets} onAdd={openNewWallet} />
      </View>

      <View className="px-5 mt-4 flex-row gap-3">
        {(['cash_in', 'cash_out', 'eload'] as const).map((type) => (
          <Pressable
            key={type}
            onPress={() => openTransaction(type)}
            accessibilityRole="button"
            accessibilityLabel={t('actionRecord', {
              type: t(TYPE_LABEL_KEY[type]),
            })}
            style={{ minHeight: 48 }}
            className={`flex-1 items-center justify-center rounded-xl active:opacity-80 ${
              type === 'cash_in'
                ? 'bg-persimmon-600'
                : 'bg-paper-50 border border-paper-300'
            }`}
          >
            <StyledText
              variant="extrabold"
              className={type === 'cash_in' ? 'text-paper-50' : 'text-ink-900'}
            >
              {t(TYPE_LABEL_KEY[type])}
            </StyledText>
          </Pressable>
        ))}
      </View>
      <View className="px-5 mt-3 flex-row gap-3">
        {(['replenish', 'adjustment'] as const).map((type) => (
          <Pressable
            key={type}
            onPress={() => openTransaction(type)}
            accessibilityRole="button"
            accessibilityLabel={t('actionRecord', {
              type: t(TYPE_LABEL_KEY[type]),
            })}
            style={{ minHeight: 48 }}
            className="flex-1 items-center justify-center rounded-xl active:opacity-70"
          >
            <StyledText variant="semibold" className="text-persimmon-700">
              {type === 'replenish' ? t('actionAddFloat') : t('actionAdjust')}
            </StyledText>
          </Pressable>
        ))}
      </View>

      <View
        className={`px-5 mt-5 ${query ? 'opacity-40' : ''}`}
        pointerEvents={query ? 'none' : 'auto'}
        accessibilityElementsHidden={!!query}
        importantForAccessibility={query ? 'no-hide-descendants' : 'auto'}
      >
        <DateRangeSelector activeRange={preset} onRangeChange={setPreset} />
      </View>

      <View className="px-5 mt-5 mb-3">
        <StyledText
          variant="extrabold"
          accessibilityRole="header"
          className="text-lg text-ink-900"
        >
          {t('recordsTitle')}
        </StyledText>
        {query ? (
          <StyledText variant="regular" className="text-sm text-ink-600 mt-1">
            {t('searchAllDates')}
          </StyledText>
        ) : null}
      </View>
    </View>
  );

  const empty = (
    <View className={`${CONTENT} px-5`}>
      <View className="items-center rounded-2xl border border-dashed border-ink-200 bg-paper-50 px-6 py-8">
        <SariMascot state="empty" size={96} style={{ marginBottom: 12 }} />
        <StyledText
          variant="extrabold"
          className="text-lg text-ink-900 text-center"
        >
          {query ? t('noResultsTitle', { query }) : t('emptyTitle')}
        </StyledText>
        <StyledText
          variant="regular"
          className="text-sm text-ink-600 text-center mt-1"
        >
          {query ? t('noResultsBody') : t('emptyBody')}
        </StyledText>
      </View>
    </View>
  );

  const footer = (
    <View className={CONTENT}>
      <SettingsSection title={t('incomeTitle')}>
        <View className="px-4 py-4">
          {summary ? (
            <>
              <StyledText variant="extrabold" className="text-2xl text-ink-900">
                {formatPesos(summary.serviceIncome)}
              </StyledText>
              <StyledText
                variant="regular"
                className="text-sm text-ink-600 mt-1"
              >
                {t('incomeSummary', {
                  count: summary.transactionCount,
                  drawer: signedPesos(summary.cashDrawerNet),
                })}
              </StyledText>
              {query ? (
                <StyledText
                  variant="regular"
                  className="text-xs text-ink-600 mt-1"
                >
                  {t('incomeRangeNote')}
                </StyledText>
              ) : null}
            </>
          ) : summaryQuery.isError ? (
            <View className="flex-row items-center justify-between gap-3">
              <StyledText
                variant="medium"
                className="flex-1 text-sm text-ink-700"
              >
                {t('summaryError')}
              </StyledText>
              <Pressable
                onPress={() => void summaryQuery.refetch()}
                accessibilityRole="button"
                style={{ minHeight: 48 }}
                className="px-4 justify-center rounded-xl bg-paper-50 border border-paper-300 active:opacity-70"
              >
                <StyledText variant="semibold" className="text-ink-900">
                  {t('retry')}
                </StyledText>
              </Pressable>
            </View>
          ) : (
            <Skeleton height={56} />
          )}
        </View>
      </SettingsSection>
    </View>
  );

  return (
    <View className="flex-1 bg-paper-200">
      <MoreDetailHeader
        title={t('title')}
        subtitle={t('subtitle')}
        onBack={goBackToMore}
        backAccessibilityLabel={t('backLabel')}
      />
      {isLoading ? (
        <View className="px-5 mt-5 gap-3">
          <Skeleton height={44} />
          <Skeleton height={48} />
          <Skeleton height={76} />
          <Skeleton height={76} />
        </View>
      ) : isError ? (
        <View className="px-5 py-16 items-center">
          <StyledText variant="medium" className="text-ink-700 mb-3">
            {t('loadError')}
          </StyledText>
          <Pressable
            onPress={() => {
              void walletsQuery.refetch();
              void transactionsQuery.refetch();
            }}
            accessibilityRole="button"
            className="px-4 py-3 rounded-xl bg-paper-50 border border-paper-300 active:opacity-70"
          >
            <StyledText variant="semibold" className="text-ink-900">
              {t('retry')}
            </StyledText>
          </Pressable>
        </View>
      ) : (
        <FlatList
          data={transactions}
          keyExtractor={keyOf}
          renderItem={renderItem}
          ListHeaderComponent={header}
          ListEmptyComponent={empty}
          ListFooterComponent={footer}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          showsVerticalScrollIndicator={false}
          initialNumToRender={8}
          windowSize={7}
          contentContainerStyle={{ paddingBottom: bottomOffset + 24 }}
        />
      )}

      <TransactionDetailSheet
        item={selected}
        onClose={() => setSelected(null)}
        onVoid={handleVoid}
      />
    </View>
  );
}

export default withProf(EServicesLedger, 'settings/e-services-ledger');
