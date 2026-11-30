import { memo, useCallback, useEffect, useRef, useState } from 'react';
import { View, TextInput, TouchableOpacity } from 'react-native';
import { FontAwesome } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { StyledText } from '@/components/elements';
import { useUpsertStocktakeCount } from '@/hooks/useStocktake';
import type { Product } from '@/types/products.types';

type IconName = React.ComponentProps<typeof FontAwesome>['name'];

interface StocktakeCountRowProps {
  sessionId: string;
  product: Product;
  expectedQty: number;
  countedQty: number | null;
}

const TYPE_DEBOUNCE_MS = 350;
const toText = (qty: number | null) => (qty === null ? '' : String(qty));

// Owns its own mutation so pending and success states re-render this row, never the whole list.
export const StocktakeCountRow = memo(function StocktakeCountRow({
  sessionId,
  product,
  expectedQty,
  countedQty,
}: StocktakeCountRowProps) {
  const { t } = useTranslation('stocktake');
  const { mutate } = useUpsertStocktakeCount();
  const [text, setText] = useState(() => toText(countedQty));
  const focused = useRef(false);
  const pending = useRef<{ timer: ReturnType<typeof setTimeout>; qty: number } | null>(null);

  const save = useCallback(
    (qty: number) =>
      mutate({ sessionId, productId: product.id, expectedQty, countedQty: qty }),
    [mutate, sessionId, product.id, expectedQty],
  );

  const flush = useCallback(() => {
    const p = pending.current;
    if (!p) return;
    clearTimeout(p.timer);
    pending.current = null;
    save(p.qty);
  }, [save]);

  // Keep typed text while focused; otherwise follow the cache (rollback, other writers).
  useEffect(() => {
    if (!focused.current && !pending.current) setText(toText(countedQty));
  }, [countedQty]);

  // A row scrolled out of the window or collapsed must not drop a typed count.
  useEffect(() => flush, [flush]);

  const setNow = (qty: number) => {
    if (pending.current) clearTimeout(pending.current.timer);
    pending.current = null;
    setText(String(qty));
    save(qty);
  };

  const onChangeText = (raw: string) => {
    const digits = raw.replace(/[^0-9]/g, '');
    setText(digits);
    if (pending.current) clearTimeout(pending.current.timer);
    pending.current = null;
    if (digits === '') return;
    const qty = parseInt(digits, 10);
    pending.current = { qty, timer: setTimeout(flush, TYPE_DEBOUNCE_MS) };
  };

  const onBlur = () => {
    focused.current = false;
    flush();
    if (text === '') setText(toText(countedQty));
  };

  // Status follows what is on screen, so feedback is instant while typing.
  const liveQty = text === '' ? countedQty : parseInt(text, 10);
  const unit = product.retail_unit_name || 'Pc';
  const delta = liveQty === null ? null : liveQty - expectedQty;
  const base = liveQty ?? 0;
  // Minus on an uncounted row still records zero; it only stops once zero is counted.
  const atZero = liveQty === 0;

  // Status uses text plus icon so meaning never depends on color alone.
  const status: { icon: IconName; color: string; chip: string; text: string; textCls: string; accent: string } =
    delta === null
      ? { icon: 'circle-o', color: '#564E45', chip: 'bg-paper-100', textCls: 'text-ink-600', accent: 'bg-paper-300', text: t('notCounted') }
      : delta === 0
        ? { icon: 'check-circle', color: '#4F7A24', chip: 'bg-sage-50', textCls: 'text-sage-700', accent: 'bg-sage-500', text: t('matches') }
        : delta < 0
          ? { icon: 'arrow-down', color: '#C13030', chip: 'bg-semantic-danger-50', textCls: 'text-semantic-danger', accent: 'bg-semantic-danger', text: t('shortBy', { count: -delta, unit }) }
          : { icon: 'arrow-up', color: '#2E6FA8', chip: 'bg-semantic-info-50', textCls: 'text-semantic-info', accent: 'bg-semantic-info', text: t('extraBy', { count: delta, unit }) };

  return (
    <View className="bg-paper-50 rounded-xl border border-paper-300 mb-2 flex-row overflow-hidden">
      <View className={`w-1 ${status.accent}`} />
      <View className="flex-1 p-3 gap-y-3">
        <View className="flex-row items-start gap-x-2">
          <View className="flex-1">
            <StyledText variant="extrabold" className="text-ink-900 text-base" numberOfLines={2}>
              {product.name}
            </StyledText>
            <StyledText variant="medium" className="text-ink-600 text-sm">
              {t('appSays', { qty: expectedQty, unit })}
            </StyledText>
          </View>
          <View className={`flex-row items-center gap-x-1 px-2 py-1 rounded-full ${status.chip}`}>
            <FontAwesome name={status.icon} size={12} color={status.color} />
            <StyledText variant="extrabold" className={`text-xs ${status.textCls}`}>
              {status.text}
            </StyledText>
          </View>
        </View>

        <View className="flex-row items-center gap-x-2">
          {delta !== 0 ? (
            <TouchableOpacity
              onPress={() => setNow(expectedQty)}
              accessibilityRole="button"
              accessibilityLabel={t('sameAsAppA11y', { qty: expectedQty, unit })}
              className="flex-1 h-12 rounded-lg bg-sage-50 border border-sage-200 flex-row items-center justify-center gap-x-1.5 active:bg-sage-100"
            >
              <FontAwesome name="check" size={12} color="#2C4413" />
              <StyledText variant="extrabold" className="text-sage-700 text-sm" numberOfLines={1}>
                {t('sameAsApp', { qty: expectedQty })}
              </StyledText>
            </TouchableOpacity>
          ) : (
            <View className="flex-1" />
          )}

          <View className="flex-row items-center rounded-lg border border-paper-400 bg-paper-100 overflow-hidden">
            <TouchableOpacity
              onPress={() => setNow(Math.max(0, base - 1))}
              disabled={atZero}
              accessibilityRole="button"
              accessibilityLabel={t('decreaseCount')}
              accessibilityState={{ disabled: atZero }}
              className={`w-12 h-12 items-center justify-center active:bg-paper-200 ${atZero ? 'opacity-40' : ''}`}
            >
              <FontAwesome name="minus" size={14} color="#28231D" />
            </TouchableOpacity>
            <TextInput
              value={text}
              placeholder="—"
              placeholderTextColor="#7A7165"
              accessibilityLabel={`${product.name}, ${t('counted')}`}
              onChangeText={onChangeText}
              onFocus={() => {
                focused.current = true;
              }}
              onBlur={onBlur}
              keyboardType="number-pad"
              selectTextOnFocus
              maxLength={6}
              className="w-16 h-12 bg-paper-50 border-x border-paper-300 text-center font-bold text-lg text-ink-900"
            />
            <TouchableOpacity
              onPress={() => setNow(base + 1)}
              accessibilityRole="button"
              accessibilityLabel={t('increaseCount')}
              className="w-12 h-12 items-center justify-center active:bg-paper-200"
            >
              <FontAwesome name="plus" size={14} color="#28231D" />
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </View>
  );
});
