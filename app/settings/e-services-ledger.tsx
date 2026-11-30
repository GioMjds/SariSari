import { withProf } from '@/utils/perf';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, View } from 'react-native';
import { format } from 'date-fns';
import { StyledText } from '@/components/elements';
import { useTabBarBottomOffset } from '@/components/layout';
import { goBackToMore, MoreDetailHeader } from '@/components/more';
import { DateRangeSelector } from '@/components/reports';
import { DigitalTransactionModal } from '@/components/services/DigitalTransactionModal';
import { signedPesos, TYPE_LABEL_KEY } from '@/components/services/eServicesFormat';
import { TransactionCard } from '@/components/services/TransactionCard';
import { TransactionDetailSheet } from '@/components/services/TransactionDetailSheet';
import { WalletChips } from '@/components/services/WalletChips';
import { WalletModal } from '@/components/services/WalletModal';
import { SettingsSection } from '@/components/settings/SettingsPrimitives';
import { SearchBar, Skeleton } from '@/components/ui';
import {
  useCreateWallet,
  useDigitalServicesSummary,
  useDigitalTransactions,
  useRecordDigitalTransaction,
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

function EServicesLedger() {
  const { t } = useTranslation('eServices');
  const bottomOffset = useTabBarBottomOffset();
  const addToast = useToastStore((state) => state.addToast);

  const [preset, setPreset] = useState<DateRangeType>('today');
  const [search, setSearch] = useState('');
  const [transactionType, setTransactionType] = useState<
    DigitalTransactionType | null
  >(null);
  const [walletModalOpen, setWalletModalOpen] = useState(false);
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
    startDate,
    endDate,
    undefined,
    query,
  );
  const summaryQuery = useDigitalServicesSummary(startDate, endDate);
  const createWallet = useCreateWallet();
  const recordTransaction = useRecordDigitalTransaction();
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
                  message: e instanceof Error ? e.message : t('voidFailed'),
                  variant: 'danger',
                }),
            }),
        },
      ],
    );
  };

  const openTransaction = (type: DigitalTransactionType) => {
    if (wallets.length === 0) {
      addToast({ message: t('addWalletFirst'), variant: 'danger' });
      return;
    }
    setTransactionType(type);
  };

  const isLoading = walletsQuery.isLoading || transactionsQuery.isLoading;
  const isError = walletsQuery.isError || transactionsQuery.isError;

  return (
    <View className="flex-1 bg-paper-200">
      <MoreDetailHeader
        title={t('title')}
        subtitle={t('subtitle')}
        onBack={goBackToMore}
        backAccessibilityLabel={t('backLabel')}
      />
      <ScrollView
        contentContainerStyle={{ paddingBottom: bottomOffset + 24 }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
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
          <>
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
              <WalletChips
                wallets={wallets}
                onAdd={() => setWalletModalOpen(true)}
              />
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
                  className="flex-1 items-center justify-center rounded-xl bg-persimmon-600 active:opacity-80"
                >
                  <StyledText variant="extrabold" className="text-paper-50">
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
                  className="flex-1 items-center justify-center rounded-xl bg-paper-50 border border-paper-300 active:opacity-70"
                >
                  <StyledText variant="extrabold" className="text-ink-900">
                    {type === 'replenish'
                      ? t('actionAddFloat')
                      : t('actionAdjust')}
                  </StyledText>
                </Pressable>
              ))}
            </View>

            <View className="px-5 mt-5">
              <DateRangeSelector
                activeRange={preset}
                onRangeChange={setPreset}
              />
            </View>

            <View className="px-5 mt-5">
              <StyledText
                variant="extrabold"
                accessibilityRole="header"
                className="text-lg text-ink-900 mb-3"
              >
                {t('recordsTitle')}
              </StyledText>
              {transactions.length === 0 ? (
                <View className="rounded-2xl border border-dashed border-ink-300 px-4 py-6">
                  <StyledText variant="semibold" className="text-ink-900">
                    {query
                      ? t('noResultsTitle', { query })
                      : t('emptyTitle')}
                  </StyledText>
                  <StyledText
                    variant="regular"
                    className="text-sm text-ink-600 mt-1"
                  >
                    {query ? t('noResultsBody') : t('emptyBody')}
                  </StyledText>
                </View>
              ) : (
                transactions.map((item) => (
                  <TransactionCard
                    key={item.id}
                    item={item}
                    onPress={setSelected}
                  />
                ))
              )}
            </View>

            <SettingsSection title={t('incomeTitle')}>
              <View className="px-4 py-4">
                <StyledText
                  variant="extrabold"
                  className="text-2xl text-ink-900"
                >
                  {formatPesos(summary?.serviceIncome ?? 0)}
                </StyledText>
                <StyledText
                  variant="regular"
                  className="text-sm text-ink-600 mt-1"
                >
                  {t('incomeSummary', {
                    count: summary?.transactionCount ?? 0,
                    drawer: signedPesos(summary?.cashDrawerNet ?? 0),
                  })}
                </StyledText>
              </View>
            </SettingsSection>
          </>
        )}
      </ScrollView>

      <TransactionDetailSheet
        item={selected}
        onClose={() => setSelected(null)}
        onVoid={handleVoid}
      />
      <DigitalTransactionModal
        visible={transactionType !== null}
        wallets={wallets}
        initialType={transactionType ?? 'cash_in'}
        onClose={() => setTransactionType(null)}
        onSubmit={async (data) => {
          await recordTransaction.mutateAsync(data);
        }}
      />
      <WalletModal
        visible={walletModalOpen}
        onClose={() => setWalletModalOpen(false)}
        onSubmit={async (data) => {
          await createWallet.mutateAsync(data);
        }}
      />
    </View>
  );
}

export default withProf(EServicesLedger, 'settings/e-services-ledger');
