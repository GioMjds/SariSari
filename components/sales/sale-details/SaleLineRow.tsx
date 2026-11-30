import { StyledText } from '@/components/elements';
import { MoneyText } from '@/components/ui';
import { formatPesos } from '@/lib/money';
import type { SaleItemWithProduct } from '@/types';
import { soldQty } from '@/utils';
import { View } from 'react-native';
import { TABULAR } from './layout';
import { amountClass } from './saleStatus';

interface SaleLineRowProps {
  item: SaleItemWithProduct;
  /** First recorded unit price, set when a price correction changed this line. */
  originalPrice?: number | undefined;
  voided: boolean;
  isLast: boolean;
  /** Qty column width, scaled with text size by the list so "12×" never clips. */
  qtyColumn: { minWidth: number };
}

// One receipt line: qty, name with unit price and badges, line total.
export function SaleLineRow({ item, originalPrice, voided, isLast, qtyColumn }: SaleLineRowProps) {
  const qty = soldQty(item);
  const unit = item.sold_unit_name ?? 'pc';
  const lineTotal = qty * item.price;
  const oldPrice = originalPrice !== item.price ? originalPrice : undefined;
  const fixed = oldPrice !== undefined;

  return (
    <View
      accessible
      accessibilityLabel={`${qty} ${unit} ${item.product_name} at ${formatPesos(item.price)}${
        fixed ? `, corrected from ${formatPesos(oldPrice)}` : ''
      }, ${formatPesos(lineTotal)}`}
      className={`py-3 flex-row items-start ${isLast ? '' : 'border-b border-dashed border-ink-200'}`}
    >
      <StyledText variant="extrabold" className="text-ink-700 text-base pr-1" style={[TABULAR, qtyColumn]}>
        {qty}×
      </StyledText>
      <View className="flex-1 pr-3">
        <StyledText variant="extrabold" className="text-ink-900 text-base" numberOfLines={2}>
          {item.product_name}
        </StyledText>
        <View className="flex-row items-center flex-wrap mt-1 gap-x-2 gap-y-1">
          <StyledText variant="medium" className="text-mono text-ink-500 text-sm">
            {unit} ×{' '}
            {fixed && (
              <StyledText variant="medium" className="text-ink-400 line-through">
                {formatPesos(oldPrice)}{' '}
              </StyledText>
            )}
            {formatPesos(item.price)}
          </StyledText>
          {!!item.conversion_factor && (
            <View className="bg-paper-200 rounded-md px-1.5 py-0.5">
              <StyledText variant="medium" className="text-mono text-ink-700 text-xs">
                {item.conversion_factor} pcs each
              </StyledText>
            </View>
          )}
          {fixed && (
            <View className="bg-paper-200 rounded-md px-1.5 py-0.5">
              <StyledText variant="medium" className="text-ink-700 text-xs">
                Price fixed
              </StyledText>
            </View>
          )}
        </View>
      </View>
      <MoneyText value={lineTotal} className={`text-base ${amountClass(voided)}`} />
    </View>
  );
}
