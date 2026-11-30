import { StyledText } from '@/components/elements';
import { formatPesos } from '@/lib/money';
import { ICON_COLOR } from '@/lib/theme';
import type { SaleItemWithProduct } from '@/types';
import { saleProfit } from '@/utils';
import { FontAwesome } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { MotiView } from 'moti';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { TABULAR } from './layout';

interface SaleProfitRowProps {
  items: SaleItemWithProduct[];
}

// Owner-only profit line, collapsed by default so the screen is safe to show a customer.
export function SaleProfitRow({ items }: SaleProfitRowProps) {
  const [shown, setShown] = useState(false);
  const { profit, margin, missingCost } = saleProfit(items);
  const allMissing = missingCost === items.length;
  const marginPct = Math.round(margin * 100);

  return (
    <Pressable
      onPress={() => {
        Haptics.selectionAsync().catch(() => {});
        setShown((v) => !v);
      }}
      accessibilityRole="button"
      accessibilityState={{ expanded: shown }}
      accessibilityLabel={
        !shown
          ? 'Show profit for this sale'
          : allMissing
            ? 'Profit unknown, no cost prices saved. Tap to hide.'
            : `Profit ${formatPesos(profit)}, ${marginPct} percent margin. Tap to hide.`
      }
      className="mx-5 mt-3 min-h-12 px-4 py-3 rounded-xl border border-paper-300 bg-paper-50 active:bg-paper-100"
    >
      <View className="flex-row items-center">
        <FontAwesome name={shown ? 'eye-slash' : 'eye'} size={14} color={ICON_COLOR.inkMuted} />
        <StyledText variant="extrabold" className="text-ink-700 text-sm ml-2 flex-1">
          {shown ? 'Profit on this sale' : 'Show profit'}
        </StyledText>
        {shown && !allMissing && (
          <MotiView from={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ type: 'timing', duration: 200 }}>
            <StyledText variant="extrabold" className="text-sage-700 text-base" style={TABULAR}>
              {formatPesos(profit)}
              <StyledText variant="medium" className="text-ink-500 text-sm">
                {`  ${marginPct}%`}
              </StyledText>
            </StyledText>
          </MotiView>
        )}
      </View>
      {shown && missingCost > 0 && (
        <StyledText variant="regular" className="text-ink-500 text-xs mt-1.5">
          {allMissing
            ? 'No cost price saved for these items, so profit is unknown.'
            : `${missingCost} ${missingCost === 1 ? 'item has' : 'items have'} no cost price, so profit is partial.`}
        </StyledText>
      )}
    </Pressable>
  );
}
