import { memo, useMemo } from 'react';
import { Pressable, View } from 'react-native';
import { FontAwesome } from '@expo/vector-icons';
import { format, isValid } from 'date-fns';
import { useTranslation } from 'react-i18next';
import { StyledText } from '@/components/elements';
import { StatusPill } from '@/components/ui';
import { formatPesos } from '@/lib';
import { ICON_COLOR } from '@/lib/theme';
import type { SaleCorrectionReportRow } from '@/types/corrections.types';
import {
  getKindMeta,
  getReasonIcon,
  useReasonLabel,
} from './correctionMeta';
import { saleRef } from './correctionsFilter';

interface CorrectionCardProps {
  item: SaleCorrectionReportRow;
  onPress: (saleId: number) => void;
}

function MetaRow({ label, value }: { label: string; value: string }) {
  return (
    <View className="flex-row items-center justify-between">
      <StyledText variant="regular" className="text-ink-600 text-xs">
        {label}
      </StyledText>
      <StyledText
        variant="semibold"
        className="text-ink-800 text-xs capitalize flex-1 text-right ml-3"
        numberOfLines={1}
      >
        {value}
      </StyledText>
    </View>
  );
}

export const CorrectionCard = memo(function CorrectionCard({
  item,
  onPress,
}: CorrectionCardProps) {
  const { t } = useTranslation('corrections');
  const reasonLabel = useReasonLabel();

  const kind = getKindMeta(item.kind);
  const kindLabel = t(kind.labelKey);
  const ref = saleRef(item.saleId);
  const amount = formatPesos(item.saleTotalAtCorrection);
  const reason = reasonLabel(item.actorReasonCode);
  const when = useMemo(() => {
    const d = new Date(item.createdAt);
    return isValid(d) ? format(d, 'MMM d, yyyy · h:mm a') : '—';
  }, [item.createdAt]);

  return (
    <Pressable
      onPress={() => onPress(item.saleId)}
      accessibilityRole="button"
      accessibilityLabel={t('a11y_card', {
        ref,
        kind: kindLabel,
        amount,
        reason,
        when,
        actor: item.actorUser,
      })}
      accessibilityHint={t('view_sale')}
      className="bg-paper-50 rounded-2xl border border-ink-100 p-4 mb-3 active:bg-paper-100"
    >
      <View className="flex-row items-center justify-between">
        <StatusPill variant={kind.variant} size="sm">
          {kindLabel}
        </StatusPill>
        <StyledText
          variant="medium"
          className="text-ink-600 text-xs"
          style={{ fontVariant: ['tabular-nums'] }}
        >
          {when}
        </StyledText>
      </View>

      <View className="flex-row items-center mt-3">
        <View className="flex-1 pr-3">
          <StyledText variant="extrabold" className="text-ink-900 text-base">
            {t('sale_ref', { ref })}
          </StyledText>
          <View className="flex-row items-center gap-1.5 mt-1">
            <FontAwesome
              name={getReasonIcon(item.actorReasonCode)}
              size={12}
              color={ICON_COLOR.inkMuted}
            />
            <StyledText
              variant="medium"
              className="text-ink-700 text-sm flex-1"
              numberOfLines={1}
            >
              {reason}
            </StyledText>
          </View>
        </View>
        <View className="items-end">
          <StyledText
            variant="extrabold"
            className="text-cinnamon-600 text-base"
            style={{ fontVariant: ['tabular-nums'] }}
          >
            {amount}
          </StyledText>
          <StyledText variant="regular" className="text-ink-600 text-xs">
            {t('sale_total_at_event')}
          </StyledText>
        </View>
        <FontAwesome
          name="chevron-right"
          size={12}
          color={ICON_COLOR.inkFaint}
          style={{ marginLeft: 12 }}
        />
      </View>

      <View className="mt-3 pt-3 border-t border-ink-100 gap-1.5">
        <MetaRow label={t('actor_label')} value={item.actorUser} />
        {item.witnessUser ? (
          <MetaRow label={t('witness_label_short')} value={item.witnessUser} />
        ) : null}
        {item.actorNote ? (
          <View className="bg-paper-100 rounded-xl p-3 mt-1">
            <StyledText variant="regular" className="text-ink-700 text-sm">
              {item.actorNote}
            </StyledText>
          </View>
        ) : null}
      </View>
    </Pressable>
  );
});
