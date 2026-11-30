import { StyledText } from '@/components/elements';
import { formatPesos, tryParsePesosInput } from '@/lib/money';
import { ICON_COLOR } from '@/lib/theme';
import { soldQty } from '@/utils';
import { FontAwesome } from '@expo/vector-icons';
import { memo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, TextInput, View } from 'react-native';

interface PriceCorrectionItemRowProps {
  item: { id: number; product_name: string; quantity: number; price: number };
  editValue: string | undefined;
  onChangeEdit: (saleItemId: number, value: string) => void;
  onResetItem: (saleItemId: number) => void;
}

const TABULAR = { fontVariant: ['tabular-nums' as const] };
const INPUT_BASE =
  'flex-row items-center bg-paper-50 border rounded-xl px-3 min-h-12';
const INPUT_TONE = {
  invalid: 'border-semantic-danger bg-semantic-danger-50',
  changed: 'border-cinnamon-500 bg-cinnamon-50',
  focused: 'border-persimmon-500',
  idle: 'border-ink-200',
} as const;

// One editable line. Memoized with primitive props, so typing in one price re-renders only that row.
export const PriceCorrectionItemRow = memo(function PriceCorrectionItemRow({
  item,
  editValue = '',
  onChangeEdit,
  onResetItem,
}: PriceCorrectionItemRowProps) {
  const { t } = useTranslation('corrections');
  const [focused, setFocused] = useState(false);

  const edited = editValue.trim() !== '';
  const parsed = edited ? tryParsePesosInput(editValue) : item.price;
  const invalid = edited && !(parsed > 0);
  const changed = edited && !invalid && parsed !== item.price;

  const qty = soldQty(item);
  const orig = item.price * qty;
  const next = parsed * qty;
  const delta = next - orig;
  const tone = invalid
    ? INPUT_TONE.invalid
    : changed
      ? INPUT_TONE.changed
      : focused
        ? INPUT_TONE.focused
        : INPUT_TONE.idle;

  return (
    <View className="bg-paper-100 p-3 rounded-xl border border-ink-100 gap-2">
      <View className="flex-row items-center">
        <View className="flex-1 mr-3">
          <StyledText variant="extrabold" className="text-ink-900 text-sm" numberOfLines={1}>
            {item.product_name}
          </StyledText>
          <StyledText variant="regular" className="text-ink-500 text-xs mt-0.5" style={TABULAR}>
            {t('pc_item_was', { qty, price: formatPesos(item.price) })}
          </StyledText>
        </View>

        <View className="flex-row items-center gap-2">
          {edited && (
            <Pressable
              onPress={() => onResetItem(item.id)}
              hitSlop={12}
              accessibilityRole="button"
              accessibilityLabel={t('pc_item_reset', { name: item.product_name })}
              className="w-8 h-8 rounded-full bg-paper-200 border border-ink-100 items-center justify-center active:opacity-70"
            >
              <FontAwesome name="times" size={12} color={ICON_COLOR.inkMuted} />
            </Pressable>
          )}
          <View className={`${INPUT_BASE} ${tone}`}>
            <StyledText variant="semibold" className="text-ink-700 text-base">
              ₱
            </StyledText>
            <TextInput
              value={editValue}
              onChangeText={(v) => onChangeEdit(item.id, v)}
              onFocus={() => setFocused(true)}
              onBlur={() => setFocused(false)}
              placeholder={(item.price / 100).toString()}
              placeholderTextColor={ICON_COLOR.inkFaint}
              keyboardType="decimal-pad"
              selectTextOnFocus
              accessibilityLabel={t('pc_item_input', { name: item.product_name })}
              className="text-ink-900 text-base font-bold w-20 text-right py-2"
              style={TABULAR}
            />
          </View>
        </View>
      </View>

      {invalid && (
        <StyledText variant="medium" className="text-semantic-danger text-xs" accessibilityRole="alert">
          {t('pc_item_invalid')}
        </StyledText>
      )}

      {changed && (
        <View className="flex-row items-center justify-between pt-2 border-t border-ink-100">
          <StyledText variant="medium" className="text-ink-700 text-xs" style={TABULAR}>
            {formatPesos(orig)} {'→ '}
            <StyledText variant="extrabold" className="text-ink-900 text-xs">
              {formatPesos(next)}
            </StyledText>
          </StyledText>
          <View
            className={`px-2 py-0.5 rounded-md ${
              delta < 0 ? 'bg-sage-100' : 'bg-semantic-warning-100'
            }`}
          >
            <StyledText
              variant="extrabold"
              className={`text-xs ${
                delta < 0 ? 'text-sage-700' : 'text-semantic-warning-700'
              }`}
              style={TABULAR}
            >
              {delta > 0 ? '+' : ''}
              {formatPesos(delta)}
            </StyledText>
          </View>
        </View>
      )}
    </View>
  );
});
