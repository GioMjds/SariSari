import { memo, useCallback, useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { FontAwesome } from '@expo/vector-icons';
import { format, isValid } from 'date-fns';
import { useTranslation } from 'react-i18next';
import type { CreditHistory, Payment } from '@/types/credits.types';
import { formatPesos } from '@/lib/money';
import {
  groupLedgerByMonth,
  matchesSearch,
  type LedgerMonth,
} from '@/lib/creditDetails';
import { parseStoredTimestamp } from '@/utils/timezone';
import { StyledText } from '@/components/elements';
import { SEARCH_MIN_ITEMS, TabContentSearch } from './TabContentSearch';
import { LedgerEmptyState } from './LedgerEmptyState';
import { channelLabel } from '@/lib/payment-channels';
import { methodLabel } from './labels';
import { PaymentProofModal } from './PaymentProofModal';

const LEDGER_FILTERS = ['all', 'credit', 'payment'] as const;
type LedgerFilter = (typeof LEDGER_FILTERS)[number];

const LEDGER_PAGE_SIZE = 40;

const LEDGER_ICON_COLOR = {
  credit: '#C8460F',
  payment: '#4F7A24',
} as const;

interface LedgerTabContentProps {
  history: CreditHistory[];
  payments: Payment[];
  searchValue: string;
  onSearchChange: (next: string) => void;
}

export function LedgerTabContent({
  history,
  payments,
  searchValue,
  onSearchChange,
}: LedgerTabContentProps) {
  const { t } = useTranslation('utang');
  const [filter, setFilter] = useState<LedgerFilter>('all');
  const [limit, setLimit] = useState(LEDGER_PAGE_SIZE);
  const [proofPaymentId, setProofPaymentId] = useState<number | null>(null);

  const paymentById = useMemo(
    () => new Map(payments.map((p) => [p.id, p] as const)),
    [payments],
  );

  const counts = useMemo(() => {
    let credit = 0;
    for (const entry of history) if (entry.type === 'credit') credit += 1;
    return {
      all: history.length,
      credit,
      payment: history.length - credit,
    } satisfies Record<LedgerFilter, number>;
  }, [history]);

  const months = useMemo(() => {
    const filtered = history.filter(
      (entry) =>
        (filter === 'all' || entry.type === filter) &&
        matchesSearch(searchValue, [entry.description]),
    );
    return groupLedgerByMonth(filtered);
  }, [history, filter, searchValue]);

  const shownTotal = useMemo(
    () => months.reduce((total, month) => total + month.entries.length, 0),
    [months],
  );

  const visibleMonths = useMemo(
    () => paginateMonths(months, limit),
    [months, limit],
  );

  const handleSearchChange = useCallback(
    (next: string) => {
      setLimit(LEDGER_PAGE_SIZE);
      onSearchChange(next);
    },
    [onSearchChange],
  );

  const handleFilterChange = useCallback((next: LedgerFilter) => {
    setFilter(next);
    setLimit(LEDGER_PAGE_SIZE);
  }, []);

  const handleViewProof = useCallback((paymentId: number) => {
    setProofPaymentId(paymentId);
  }, []);

  const handleCloseProof = useCallback(() => setProofPaymentId(null), []);

  if (history.length === 0) {
    return (
      <LedgerEmptyState
        title={t('detailLedgerEmptyTitle')}
        body={t('detailLedgerEmptyBody')}
      />
    );
  }

  const remaining = shownTotal - limit;

  return (
    <View>
      {history.length >= SEARCH_MIN_ITEMS && (
        <TabContentSearch
          value={searchValue}
          onChange={handleSearchChange}
          resultCount={shownTotal}
          totalCount={history.length}
          placeholder={t('detailSearchLedger')}
        />
      )}

      <LedgerFilterBar
        activeFilter={filter}
        counts={counts}
        onChange={handleFilterChange}
      />

      {visibleMonths.length === 0 ? (
        <LedgerEmptyState
          title={t('detailNoMatchTitle')}
          body={t('detailNoMatchBody')}
        />
      ) : (
        visibleMonths.map((month) => (
          <LedgerMonthSection
            key={month.key}
            month={month}
            paymentById={paymentById}
            onViewProof={handleViewProof}
          />
        ))
      )}

      <PaymentProofModal
        paymentId={proofPaymentId}
        onClose={handleCloseProof}
      />

      {remaining > 0 && (
        <ShowMoreButton
          remaining={Math.min(LEDGER_PAGE_SIZE, remaining)}
          onPress={() => setLimit((l) => l + LEDGER_PAGE_SIZE)}
        />
      )}
    </View>
  );
}

function paginateMonths(months: LedgerMonth[], limit: number): LedgerMonth[] {
  const visible: LedgerMonth[] = [];
  let remaining = limit;

  for (const month of months) {
    if (remaining <= 0) break;
    const entries = month.entries.slice(0, remaining);
    visible.push({ ...month, entries });
    remaining -= entries.length;
  }

  return visible;
}

const LedgerFilterBar = memo(function LedgerFilterBar({
  activeFilter,
  counts,
  onChange,
}: {
  activeFilter: LedgerFilter;
  counts: Record<LedgerFilter, number>;
  onChange: (next: LedgerFilter) => void;
}) {
  const { t } = useTranslation('utang');
  const labels: Record<LedgerFilter, string> = {
    all: t('detailFilterAll'),
    credit: t('detailFilterCredits'),
    payment: t('detailFilterPayments'),
  };

  return (
    <View className="flex-row gap-2 mb-3" accessibilityRole="radiogroup">
      {LEDGER_FILTERS.map((key) => {
        const active = activeFilter === key;
        return (
          <Pressable
            key={key}
            onPress={() => onChange(key)}
            accessibilityRole="radio"
            accessibilityState={{ checked: active }}
            accessibilityLabel={`${labels[key]} (${counts[key]})`}
            className={`press-scale min-h-[40px] px-3.5 rounded-pill flex-row items-center border ${
              active
                ? 'bg-cinnamon-500 border-cinnamon-500'
                : 'bg-paper-50 border-ink-200'
            }`}
          >
            <StyledText
              variant={active ? 'extrabold' : 'semibold'}
              className={`text-sm ${active ? 'text-paper-50' : 'text-ink-700'}`}
            >
              {labels[key]}
            </StyledText>
            <StyledText
              variant="medium"
              className={`text-xs ml-1.5 ${
                active ? 'text-paper-200' : 'text-ink-500'
              }`}
            >
              {counts[key]}
            </StyledText>
          </Pressable>
        );
      })}
    </View>
  );
});

const LedgerMonthSection = memo(function LedgerMonthSection({
  month,
  paymentById,
  onViewProof,
}: {
  month: LedgerMonth;
  paymentById: Map<number, Payment>;
  onViewProof: (paymentId: number) => void;
}) {
  const { t } = useTranslation('utang');

  const monthLabel =
    month.date && isValid(month.date)
      ? format(month.date, 'MMMM yyyy')
      : t('detailMonthUnknown');

  const totals = [
    month.credited > 0 &&
      t('detailMonthCredited', { amount: formatPesos(month.credited) }),
    month.paid > 0 && t('detailMonthPaid', { amount: formatPesos(month.paid) }),
  ]
    .filter(Boolean)
    .join('  ');

  return (
    <View className="mb-4">
      <View className="flex-row items-baseline justify-between mb-2 px-1">
        <StyledText
          variant="extrabold"
          className="text-ink-900 text-base"
          accessibilityRole="header"
        >
          {monthLabel}
        </StyledText>
        <StyledText variant="medium" className="text-mono text-ink-500">
          {totals}
        </StyledText>
      </View>

      <View className="bg-paper-50 rounded-2xl border border-ink-100 overflow-hidden">
        {month.entries.map((entry, index) => (
          <LedgerRow
            key={`${entry.type}-${entry.id}`}
            entry={entry}
            payment={
              entry.type === 'payment' ? paymentById.get(entry.id) : undefined
            }
            first={index === 0}
            onViewProof={onViewProof}
          />
        ))}
      </View>
    </View>
  );
});

const ShowMoreButton = memo(function ShowMoreButton({
  remaining,
  onPress,
}: {
  remaining: number;
  onPress: () => void;
}) {
  const { t } = useTranslation('utang');
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      className="press-scale min-h-[44px] mb-3 rounded-xl border border-ink-200 bg-paper-50 items-center justify-center"
    >
      <StyledText variant="semibold" className="text-ink-700 text-sm">
        {t('detailShowMore', { count: remaining })}
      </StyledText>
    </Pressable>
  );
});

const LedgerRow = memo(function LedgerRow({
  entry,
  payment,
  first,
  onViewProof,
}: {
  entry: CreditHistory;
  payment: Payment | undefined;
  first: boolean;
  onViewProof: (paymentId: number) => void;
}) {
  const { t } = useTranslation('utang');
  const isCredit = entry.type === 'credit';
  const date = parseStoredTimestamp(entry.date);

  // The DB fills blank descriptions with the English 'Credit' / 'Payment'.
  const raw = entry.description?.trim();
  const description =
    raw && raw !== (isCredit ? 'Credit' : 'Payment')
      ? raw
      : t(isCredit ? 'detailCreditFallback' : 'detailPaymentFallback');

  const meta = [
    date && isValid(date)
      ? format(date, 'MMM d · h:mm a')
      : t('detailUnknownDate'),
    payment ? methodLabel(t, payment.payment_method) : null,
    payment?.channel ? channelLabel(payment.channel) : null,
  ]
    .filter(Boolean)
    .join(' · ');

  const amount = `${isCredit ? '+' : '-'}${formatPesos(entry.amount)}`;
  const balance = t('detailRunningBalance', {
    amount: formatPesos(entry.running_balance),
  });
  const iconColor = isCredit
    ? LEDGER_ICON_COLOR.credit
    : LEDGER_ICON_COLOR.payment;

  return (
    <View
      accessible
      accessibilityLabel={`${description}, ${amount}, ${meta}, ${balance}`}
      className={`flex-row items-center px-3.5 py-3 ${
        first ? '' : 'border-t border-dashed border-ink-150'
      }`}
    >
      <View
        className={`w-9 h-9 rounded-full items-center justify-center ${
          isCredit ? 'bg-persimmon-50' : 'bg-sage-50'
        }`}
      >
        <FontAwesome
          name={isCredit ? 'shopping-basket' : 'check'}
          size={13}
          color={iconColor}
        />
      </View>

      <View className="flex-1 mx-3">
        <StyledText
          variant="semibold"
          className="text-ink-900 text-sm"
          numberOfLines={1}
        >
          {description}
        </StyledText>
        <StyledText
          variant="medium"
          className="text-mono text-ink-500 mt-0.5"
          numberOfLines={1}
        >
          {meta}
        </StyledText>
        {payment && payment.proof_count ? (
          <Pressable
            onPress={() => onViewProof(payment.id)}
            accessibilityRole="button"
            accessibilityLabel={t('detailProofOpen')}
            className="press-scale self-start flex-row items-center mt-2 min-h-[44px] px-3 rounded-full bg-sage-50 border border-sage-200"
          >
            <FontAwesome
              name="paperclip"
              size={16}
              color={LEDGER_ICON_COLOR.payment}
            />
            <StyledText
              variant="extrabold"
              className="text-sm text-sage-700 ml-2"
            >
              {t('detailProofCount', { count: payment.proof_count })}
            </StyledText>
          </Pressable>
        ) : null}
      </View>

      <View className="items-end">
        <StyledText
          variant="extrabold"
          className={`text-sm ${isCredit ? 'text-ink-900' : 'text-sage-700'}`}
        >
          {amount}
        </StyledText>
        <StyledText variant="medium" className="text-mono text-ink-500 mt-0.5">
          {balance}
        </StyledText>
      </View>
    </View>
  );
});
