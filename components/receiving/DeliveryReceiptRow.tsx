import { memo } from 'react';
import { Pressable, View, type TextStyle } from 'react-native';
import { FontAwesome } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import { StyledText } from '@/components/elements';
import { Skeleton } from '@/components/ui';
import { formatPesos } from '@/lib/money';
import type { DeliveryReceiptSummary } from '@/types/deliveries.types';
import { ICON } from './iconColors';
import { receiptDate, supplierInitials } from './receiptList';

type ChipTone = 'danger' | 'success' | 'warning' | 'neutral';
type ChipStyle = { box: string; text: string; icon: string };

type StatusChipConfig = {
  tone: ChipTone;
  icon: keyof typeof FontAwesome.glyphMap;
  label: string;
};

type RowState =
  | { kind: 'draft' }
  | { kind: 'voided' }
  | { kind: 'shortage'; count: number }
  | { kind: 'complete' };

const CHIP_TONES = {
  danger: {
    box: 'bg-semantic-danger-50 border-semantic-danger-100',
    text: 'text-semantic-danger',
    icon: ICON.danger,
  },
  success: {
    box: 'bg-sage-50 border-sage-200',
    text: 'text-sage-700',
    icon: ICON.sage600,
  },
  warning: {
    box: 'bg-semantic-warning-50 border-semantic-warning-100',
    text: 'text-semantic-warning-700',
    icon: ICON.warning700,
  },
  neutral: {
    box: 'bg-ink-100 border-ink-200',
    text: 'text-ink-700',
    icon: ICON.ink500,
  },
} satisfies Record<ChipTone, ChipStyle>;

const TABULAR_NUMS: TextStyle = { fontVariant: ['tabular-nums'] };

type StateStyles = {
  card: string;
  supplierName: string;
  amount: string;
  avatarBg: string;
  avatarText: string;
  footerBorder: string;
};

const BASE_STYLES = {
  card: 'bg-paper-50 border-ink-100',
  supplierName: 'text-ink-900',
  amount: 'text-ink-900',
  avatarBg: 'bg-cinnamon-50 border-cinnamon-100',
  avatarText: 'text-cinnamon-700',
  footerBorder: 'border-ink-100',
} satisfies StateStyles;

const STATE_STYLES = {
  draft: {
    ...BASE_STYLES,
    card: 'bg-paper-50 border-dashed border-ink-300',
    amount: 'text-ink-700',
    footerBorder: 'border-dashed border-ink-200',
  },
  voided: {
    ...BASE_STYLES,
    card: 'bg-paper-100 border-ink-100',
    supplierName: 'text-ink-600',
    amount: 'text-ink-500 line-through',
    avatarBg: 'bg-ink-100 border-ink-200',
    avatarText: 'text-ink-500',
  },
  shortage: BASE_STYLES,
  complete: BASE_STYLES,
} satisfies Record<RowState['kind'], StateStyles>;

function getRowState(receipt: DeliveryReceiptSummary): RowState {
  if (receipt.status === 'draft') return { kind: 'draft' };
  if (receipt.status === 'voided') return { kind: 'voided' };
  if (receipt.shortageQty > 0)
    return { kind: 'shortage', count: receipt.shortageQty };
  return { kind: 'complete' };
}

function getStatusChip(state: RowState, t: TFunction): StatusChipConfig {
  switch (state.kind) {
    case 'draft':
      return { tone: 'warning', icon: 'pencil', label: t('statusDraft') };
    case 'voided':
      return { tone: 'neutral', icon: 'ban', label: t('tabVoided') };
    case 'shortage':
      return {
        tone: 'danger',
        icon: 'exclamation-triangle',
        label: t('shortageChip', { count: state.count }),
      };
    case 'complete':
      return { tone: 'success', icon: 'check', label: t('complete') };
  }
}

function getTimeLabel(state: RowState, time: string, t: TFunction): string {
  switch (state.kind) {
    case 'draft':
      return t('rowStarted', { time });
    case 'voided':
      return t('rowVoided', { time });
    default:
      return t('rowReceived', { time });
  }
}

function formatReceiptTime(date: Date | null, language: string): string {
  if (!date) return '—';
  return date.toLocaleTimeString(language, {
    hour: 'numeric',
    minute: '2-digit',
  });
}

function Chip({ tone, icon, label }: StatusChipConfig) {
  const s = CHIP_TONES[tone];
  return (
    <View
      className={`flex-row items-center gap-1 px-2 py-0.5 rounded-full border ${s.box}`}
    >
      <FontAwesome name={icon} size={10} color={s.icon} />
      <StyledText variant="semibold" className={`text-xs ${s.text}`}>
        {label}
      </StyledText>
    </View>
  );
}

function SupplierAvatar({
  initials,
  muted,
}: {
  initials: string;
  muted: boolean;
}) {
  return (
    <View
      className={`w-11 h-11 rounded-full items-center justify-center mr-3 border ${
        muted
          ? 'bg-ink-100 border-ink-200'
          : 'bg-cinnamon-50 border-cinnamon-100'
      }`}
    >
      <StyledText
        variant="extrabold"
        maxFontSizeMultiplier={1.3}
        className={`text-sm ${muted ? 'text-ink-500' : 'text-cinnamon-700'}`}
      >
        {initials}
      </StyledText>
    </View>
  );
}

interface DeliveryReceiptRowProps {
  receipt: DeliveryReceiptSummary;
  onPress: (id: number) => void;
}

export const DeliveryReceiptRow = memo(function DeliveryReceiptRow({
  receipt: r,
  onPress,
}: DeliveryReceiptRowProps) {
  const { t, i18n } = useTranslation('receiving');

  const state = getRowState(r);
  const styles = STATE_STYLES[state.kind];
  const chip = getStatusChip(state, t);
  const timeLabel = getTimeLabel(
    state,
    formatReceiptTime(receiptDate(r), i18n.language),
    t,
  );
  const invoice = r.invoiceNo ?? t('noInvoice');
  const isDraft = state.kind === 'draft';
  const isVoided = state.kind === 'voided';

  const accessibilityLabel = [
    r.supplierName,
    invoice,
    chip.label,
    formatPesos(r.totalCost),
    t('lineItems', { count: r.lineCount }),
    timeLabel,
  ].join(', ');

  return (
    <Pressable
      onPress={() => onPress(r.id)}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={isDraft ? t('draftHint') : t('openHint')}
      className={`mb-3 rounded-2xl border p-4 active:opacity-90 ${styles.card}`}
    >
      <View className="flex-row items-start">
        <SupplierAvatar
          initials={supplierInitials(r.supplierName)}
          muted={isVoided}
        />

        <View className="flex-1 mr-2">
          <StyledText
            variant="semibold"
            className={`text-base ${styles.supplierName}`}
            numberOfLines={2}
          >
            {r.supplierName}
          </StyledText>
          <View className="flex-row items-start mt-0.5">
            <FontAwesome
              name="file-text-o"
              size={11}
              color={ICON.ink400}
              style={{ marginTop: 3 }}
            />
            <StyledText
              variant="regular"
              className="text-xs text-ink-500 ml-1.5 flex-1"
              style={TABULAR_NUMS}
              numberOfLines={2}
            >
              {invoice} · {timeLabel}
            </StyledText>
          </View>
        </View>

        <StyledText
          variant="extrabold"
          className={`text-base ${styles.amount}`}
          style={TABULAR_NUMS}
        >
          {formatPesos(r.totalCost)}
        </StyledText>
      </View>

      <View
        className={`flex-row items-center justify-between mt-3 pt-3 border-t ${styles.footerBorder}`}
      >
        <View className="flex-row flex-wrap items-center gap-2 flex-1 mr-2">
          <Chip {...chip} />
          <StyledText variant="regular" className="text-xs text-ink-600">
            {t('lineItems', { count: r.lineCount })}
          </StyledText>
        </View>

        {isDraft ? (
          <View className="flex-row items-center gap-1.5">
            <StyledText
              variant="semibold"
              className="text-xs text-persimmon-600"
            >
              {t('continueDraft')}
            </StyledText>
            <FontAwesome
              name="chevron-right"
              size={10}
              color={ICON.persimmon600}
            />
          </View>
        ) : (
          <FontAwesome name="chevron-right" size={10} color={ICON.ink300} />
        )}
      </View>
    </Pressable>
  );
});

export function DeliveryReceiptRowSkeleton() {
  return (
    <View className="mb-3 rounded-2xl border border-ink-100 bg-paper-50 p-4">
      <View className="flex-row items-center">
        <Skeleton width={44} height={44} circle />
        <View className="flex-1 mx-3">
          <Skeleton width={'60%'} height={14} />
          <Skeleton width={'45%'} height={10} style={{ marginTop: 8 }} />
        </View>
        <Skeleton width={72} height={14} />
      </View>
      <View className="flex-row justify-between mt-3 pt-3 border-t border-ink-100">
        <Skeleton width={110} height={16} borderRadius={8} />
        <Skeleton width={12} height={12} />
      </View>
    </View>
  );
}
