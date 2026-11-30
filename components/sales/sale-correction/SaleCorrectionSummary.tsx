import { StyledText } from '@/components/elements';
import { formatPesos } from '@/lib/money';
import { ICON_COLOR } from '@/lib/theme';
import type { SaleWithItems } from '@/types/sales.types';
import { soldQty } from '@/utils';
import { FontAwesome } from '@expo/vector-icons';
import { memo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';
import { getImpactLines, type CorrectionMode } from './correctionImpact';

interface SaleCorrectionSummaryProps {
  sale: SaleWithItems;
  mode: CorrectionMode;
}

// Items shown before the "show all" toggle, so a long receipt never pushes the form off screen.
const PREVIEW_ITEMS = 3;
const TABULAR = { fontVariant: ['tabular-nums' as const] };

const TONE = {
  void: {
    pill: 'bg-semantic-danger-50 border-semantic-danger-100',
    text: 'text-semantic-danger',
    icon: 'ban',
    color: ICON_COLOR.danger,
  },
  refund: {
    pill: 'bg-cinnamon-50 border-cinnamon-200',
    text: 'text-cinnamon-950',
    icon: 'undo',
    color: ICON_COLOR.cinnamon,
  },
} as const;

// Hero card: what is being corrected, how much, and exactly what will happen.
export const SaleCorrectionSummary = memo(function SaleCorrectionSummary({
  sale,
  mode,
}: SaleCorrectionSummaryProps) {
  const { t } = useTranslation('corrections');
  const [expanded, setExpanded] = useState(false);
  const tone = TONE[mode];
  const items = sale.items ?? [];
  const hidden = Math.max(items.length - PREVIEW_ITEMS, 0);
  const shown = expanded ? items : items.slice(0, PREVIEW_ITEMS);
  const isCredit = sale.payment_type === 'credit';
  const lines = getImpactLines(
    mode,
    sale.payment_type,
    sale.total,
    sale.customer_name,
  );

  return (
    <View className="bg-paper-50 rounded-2xl border border-ink-100 shadow-paper overflow-hidden">
      <View className="px-4 pt-4 pb-3">
        <View
          className={`self-start flex-row items-center gap-1.5 px-2.5 py-1 rounded-full border ${tone.pill}`}
        >
          <FontAwesome name={tone.icon} size={12} color={tone.color} />
          <StyledText
            variant="extrabold"
            className={`text-xs label-caps ${tone.text}`}
          >
            {t(mode === 'void' ? 'kind_void' : 'kind_refund')}
          </StyledText>
        </View>

        <StyledText variant="medium" className="text-ink-500 text-xs mt-3">
          {t(mode === 'void' ? 'sc_amount_void' : 'sc_amount_refund')}
        </StyledText>
        <StyledText
          variant="black"
          className="text-ink-900 text-4xl"
          style={TABULAR}
          accessibilityLabel={formatPesos(sale.total)}
        >
          {formatPesos(sale.total)}
        </StyledText>

        <View className="flex-row items-center gap-1.5 mt-1.5">
          <FontAwesome
            name={isCredit ? 'book' : 'money'}
            size={12}
            color={ICON_COLOR.inkMuted}
          />
          <StyledText variant="medium" className="text-ink-700 text-sm shrink">
            {isCredit
              ? sale.customer_name
                ? t('sc_payment_utang', { name: sale.customer_name })
                : t('sc_payment_utang_noname')
              : t('sc_payment_cash')}
            {' · '}
            {t('sc_items', { count: items.length })}
          </StyledText>
        </View>
      </View>

      {items.length > 0 && (
        <View className="px-4 py-3 border-t border-ink-100 gap-2">
          {shown.map((item) => (
            <View key={item.id} className="flex-row items-center">
              <StyledText
                variant="extrabold"
                className="text-ink-900 text-sm w-9"
                style={TABULAR}
              >
                {soldQty(item)}x
              </StyledText>
              <StyledText
                variant="medium"
                className="text-ink-800 text-sm flex-1 mr-2"
                numberOfLines={1}
              >
                {item.product_name}
              </StyledText>
              <StyledText
                variant="semibold"
                className="text-ink-900 text-sm"
                style={TABULAR}
              >
                {formatPesos(item.price * soldQty(item))}
              </StyledText>
            </View>
          ))}
          {hidden > 0 && (
            <Pressable
              onPress={() => setExpanded((v) => !v)}
              accessibilityRole="button"
              accessibilityState={{ expanded }}
              accessibilityLabel={
                expanded ? t('sc_show_less') : t('sc_show_all', { count: items.length })
              }
              className="min-h-11 flex-row items-center justify-center gap-1.5 rounded-xl active:bg-paper-100"
            >
              <StyledText variant="extrabold" className="text-persimmon-700 text-sm">
                {expanded ? t('sc_show_less') : t('sc_show_all', { count: items.length })}
              </StyledText>
              <FontAwesome
                name={expanded ? 'chevron-up' : 'chevron-down'}
                size={11}
                color={ICON_COLOR.persimmonStrong}
              />
            </Pressable>
          )}
        </View>
      )}

      <View className="px-4 py-3 border-t border-ink-100 bg-paper-100 gap-2">
        <StyledText variant="extrabold" className="text-ink-500 text-xs label-caps">
          {t('sc_what_happens')}
        </StyledText>
        {lines.map((line) => (
          <View key={line.key} className="flex-row items-start">
            <View className="w-6 pt-0.5 items-center">
              <FontAwesome name={line.icon} size={13} color={ICON_COLOR.inkMuted} />
            </View>
            <StyledText
              variant="regular"
              className="text-ink-800 text-sm flex-1 ml-2"
              style={{ lineHeight: 20 }}
            >
              {t(line.key, line.params ?? {})}
            </StyledText>
          </View>
        ))}
      </View>
    </View>
  );
});
