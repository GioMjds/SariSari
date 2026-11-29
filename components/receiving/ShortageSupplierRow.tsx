import { Pressable, View } from 'react-native';
import { FontAwesome } from '@expo/vector-icons';
import { format, isValid } from 'date-fns';
import { useTranslation } from 'react-i18next';
import { StyledText } from '@/components/elements';
import { Skeleton } from '@/components/ui';
import { formatPesos } from '@/lib/money';
import type { SupplierShortageLine } from '@/database/deliveries';
import type { SupplierShortageRow } from '@/types/deliveries.types';
import { ICON } from './iconColors';
import { supplierInitials } from './receiptList';

const formatDate = (iso: string): string => {
  const d = new Date(iso);
  return isValid(d) ? format(d, 'MMM dd, yyyy') : '—';
};

/** Label over value pair used in summary and row footers. */
export function Stat({
  label,
  value,
  alignEnd = false,
}: {
  label: string;
  value: string;
  alignEnd?: boolean;
}) {
  return (
    <View className={alignEnd ? 'items-end' : ''}>
      <StyledText variant="regular" className="text-xs text-ink-600">
        {label}
      </StyledText>
      <StyledText
        variant="semibold"
        className="text-sm text-ink-800 mt-0.5"
        style={{ fontVariant: ['tabular-nums'] }}
      >
        {value}
      </StyledText>
    </View>
  );
}

function Avatar({ name }: { name: string }) {
  return (
    <View className="w-11 h-11 rounded-full items-center justify-center border bg-cinnamon-50 border-cinnamon-100">
      <StyledText
        variant="extrabold"
        maxFontSizeMultiplier={1.3}
        className="text-sm text-cinnamon-700"
      >
        {supplierInitials(name)}
      </StyledText>
    </View>
  );
}

interface EvidenceProps {
  lines: SupplierShortageLine[] | undefined;
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
  onOpenReceipt: (receiptId: number) => void;
}

/** The short lines behind one supplier's numbers; each opens its delivery. */
function Evidence({
  lines,
  isLoading,
  isError,
  onRetry,
  onOpenReceipt,
}: EvidenceProps) {
  const { t } = useTranslation('receiving');

  if (isLoading) {
    return (
      <View className="gap-2" accessibilityLabel={t('loading')}>
        <Skeleton width="100%" height={72} borderRadius={12} />
        <Skeleton width="100%" height={72} borderRadius={12} />
      </View>
    );
  }
  if (isError) {
    return (
      <View className="flex-row items-center justify-between">
        <StyledText
          variant="medium"
          className="flex-1 mr-2 text-xs text-semantic-danger"
          accessibilityRole="alert"
        >
          {t('errorGeneric')}
        </StyledText>
        <Pressable
          onPress={onRetry}
          accessibilityRole="button"
          style={{ minHeight: 44 }}
          className="px-3 items-center justify-center rounded-lg active:bg-paper-200"
        >
          <StyledText variant="semibold" className="text-xs text-ink-800">
            {t('retry')}
          </StyledText>
        </Pressable>
      </View>
    );
  }
  if (!lines || lines.length === 0) {
    return (
      <StyledText variant="regular" className="text-ink-600 text-xs">
        {t('reportEmpty')}
      </StyledText>
    );
  }
  return (
    <View className="gap-2">
      {lines.map((line, index) => {
        const invoice = line.invoiceNo ?? t('noInvoice');
        const date = formatDate(line.committedAt);
        return (
          <Pressable
            key={`${line.receiptId}-${index}`}
            onPress={() => onOpenReceipt(line.receiptId)}
            accessibilityRole="button"
            accessibilityLabel={[
              line.productName,
              invoice,
              date,
              `${t('expected')} ${line.expectedQty}`,
              `${t('received')} ${line.receivedQty}`,
              `${t('reportShort')} ${line.shortageQty}`,
            ].join(', ')}
            accessibilityHint={t('openHint')}
            style={{ minHeight: 48 }}
            className="bg-paper-100 p-3 rounded-xl border border-ink-100 active:bg-paper-200"
          >
            <View className="flex-row items-start justify-between">
              <StyledText
                variant="extrabold"
                className="text-ink-900 text-sm flex-1 mr-2"
                numberOfLines={2}
              >
                {line.productName}
              </StyledText>
              <FontAwesome
                name="chevron-right"
                size={10}
                color={ICON.ink300}
                style={{ marginTop: 4 }}
              />
            </View>
            <StyledText
              variant="regular"
              className="text-ink-600 text-xs mt-0.5"
              style={{ fontVariant: ['tabular-nums'] }}
            >
              {invoice} · {date}
            </StyledText>
            <View className="flex-row flex-wrap items-center gap-x-3 gap-y-1 mt-2">
              <StyledText
                variant="regular"
                className="text-ink-700 text-xs"
                style={{ fontVariant: ['tabular-nums'] }}
              >
                {t('expected')} {line.expectedQty}
              </StyledText>
              <StyledText
                variant="regular"
                className="text-ink-700 text-xs"
                style={{ fontVariant: ['tabular-nums'] }}
              >
                {t('received')} {line.receivedQty}
              </StyledText>
              <View className="flex-row items-center gap-1">
                <FontAwesome
                  name="exclamation-triangle"
                  size={10}
                  color={ICON.danger}
                />
                <StyledText
                  variant="semibold"
                  className="text-semantic-danger text-xs"
                  style={{ fontVariant: ['tabular-nums'] }}
                >
                  {t('reportShort')} {line.shortageQty}
                </StyledText>
              </View>
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

interface ShortRowProps extends Omit<EvidenceProps, 'lines'> {
  row: SupplierShortageRow;
  expanded: boolean;
  onToggle: () => void;
  evidence: SupplierShortageLine[] | undefined;
}

/** A supplier that delivered short: cost, rate meter, and expandable evidence. */
export function ShortSupplierRow({
  row,
  expanded,
  onToggle,
  evidence,
  ...evidenceProps
}: ShortRowProps) {
  const { t } = useTranslation('receiving');
  const pct = Math.round(row.shortageRate * 100);
  const shortLines = `${row.shortLines} / ${row.lines}`;

  return (
    <View className="bg-paper-50 rounded-2xl border border-ink-100 mb-3 overflow-hidden">
      <Pressable
        onPress={onToggle}
        accessibilityRole="button"
        accessibilityState={{ expanded }}
        accessibilityLabel={[
          row.supplierName,
          `${t('reportShortageValue')} ${formatPesos(row.shortageValue)}`,
          `${t('reportShortLines')} ${shortLines}`,
          `${t('reportRate')} ${pct}%`,
          t(expanded ? 'reportHideItems' : 'reportSeeItems'),
        ].join(', ')}
        className="active:bg-paper-100"
      >
        <View className="flex-row items-center p-4 pb-3">
          <Avatar name={row.supplierName} />
          <View className="flex-1 mx-3">
            <StyledText
              variant="semibold"
              className="text-base text-ink-900"
              numberOfLines={2}
            >
              {row.supplierName}
            </StyledText>
            <StyledText
              variant="regular"
              className="text-xs text-ink-600 mt-0.5"
            >
              {t('deliveryCount', { count: row.receipts })}
            </StyledText>
          </View>
          <View className="items-end">
            <StyledText
              variant="extrabold"
              className="text-base text-semantic-danger"
              style={{ fontVariant: ['tabular-nums'] }}
            >
              {formatPesos(row.shortageValue)}
            </StyledText>
            <StyledText variant="regular" className="text-xs text-ink-600">
              {t('reportShortageValue')}
            </StyledText>
          </View>
        </View>

        <View className="px-4">
          <View
            className="h-1.5 rounded-full bg-ink-100 overflow-hidden"
            importantForAccessibility="no-hide-descendants"
          >
            <View
              className="h-full rounded-full bg-semantic-danger"
              style={{ width: `${Math.min(100, Math.max(pct, 2))}%` }}
            />
          </View>
          <View className="flex-row justify-between mt-2">
            <StyledText
              variant="medium"
              className="text-xs text-ink-700"
              style={{ fontVariant: ['tabular-nums'] }}
            >
              {t('reportShortLines')} {shortLines}
            </StyledText>
            <StyledText
              variant="medium"
              className="text-xs text-ink-700"
              style={{ fontVariant: ['tabular-nums'] }}
            >
              {t('reportRate')} {pct}%
            </StyledText>
          </View>
        </View>

        <View
          style={{ minHeight: 44 }}
          className="flex-row items-center justify-center gap-1.5 mt-3 border-t border-ink-100"
        >
          <StyledText variant="semibold" className="text-xs text-persimmon-700">
            {t(expanded ? 'reportHideItems' : 'reportSeeItems')}
          </StyledText>
          <FontAwesome
            name={expanded ? 'angle-up' : 'angle-down'}
            size={14}
            color={ICON.persimmon600}
          />
        </View>
      </Pressable>

      {expanded ? (
        <View className="px-4 pb-4">
          <Evidence lines={evidence} {...evidenceProps} />
        </View>
      ) : null}
    </View>
  );
}

/** A supplier with no shortages: one quiet line, nothing to expand. */
export function FullSupplierRow({ row }: { row: SupplierShortageRow }) {
  const { t } = useTranslation('receiving');
  return (
    <View
      accessible
      accessibilityLabel={`${row.supplierName}, ${t('reportFull')}, ${t('deliveryCount', { count: row.receipts })}`}
      style={{ minHeight: 52 }}
      className="flex-row items-center bg-paper-50 rounded-xl border border-ink-100 px-4 mb-2"
    >
      <FontAwesome name="check-circle" size={14} color={ICON.sage600} />
      <StyledText
        variant="semibold"
        className="flex-1 mx-3 text-sm text-ink-800"
        numberOfLines={1}
      >
        {row.supplierName}
      </StyledText>
      <StyledText
        variant="regular"
        className="text-xs text-ink-600"
        style={{ fontVariant: ['tabular-nums'] }}
      >
        {t('deliveryCount', { count: row.receipts })}
      </StyledText>
    </View>
  );
}

/** Placeholder matching a short supplier row so nothing shifts when data lands. */
export function ShortageRowSkeleton() {
  return (
    <View className="mb-3 rounded-2xl border border-ink-100 bg-paper-50 p-4">
      <View className="flex-row items-center">
        <Skeleton width={44} height={44} circle />
        <View className="flex-1 mx-3">
          <Skeleton width={'60%'} height={14} />
          <Skeleton width={'35%'} height={10} style={{ marginTop: 8 }} />
        </View>
        <Skeleton width={64} height={14} />
      </View>
      <Skeleton width={'100%'} height={6} borderRadius={3} style={{ marginTop: 14 }} />
    </View>
  );
}
