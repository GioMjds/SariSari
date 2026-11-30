import { StyledText } from '@/components/elements';
import { MoneyText } from '@/components/ui';
import { formatPesos } from '@/lib/money';
import { ICON_COLOR } from '@/lib/theme';
import { SaleWithItems } from '@/types';
import { getSaleKind } from '@/utils';
import { FontAwesome } from '@expo/vector-icons';
import { View, useWindowDimensions } from 'react-native';
import { SaleLineRow } from './SaleLineRow';
import { SaleProfitRow } from './SaleProfitRow';
import { amountClass } from './saleStatus';

interface SaleDetailsItemListProps {
  sale: SaleWithItems;
  /** Original unit price per sale item id, for lines changed by a price correction. */
  oldPrices?: Map<number, number>;
}

// Itemised lines, receipt-style total, and the hidden profit row.
export function SaleDetailsItemList({ sale, oldPrices }: SaleDetailsItemListProps) {
  const kind = getSaleKind(sale);
  const isCancelled = kind === 'cancelled';
  const isCredit = sale.payment_type === 'credit';
  // Qty column grows with text size so "12×" never clips; capped so names keep room.
  const { fontScale } = useWindowDimensions();
  const qtyColumn = { minWidth: 40 * Math.min(fontScale, 1.8) };

  return (
    <>
      <View className="mx-5 mt-2 pb-2 flex-row border-b border-ink-300">
        <StyledText variant="extrabold" className="label-caps text-ink-400" style={qtyColumn}>
          Qty
        </StyledText>
        <StyledText variant="extrabold" className="label-caps text-ink-400 flex-1">
          Item
        </StyledText>
        <StyledText variant="extrabold" className="label-caps text-ink-400">
          Amount
        </StyledText>
      </View>

      <View className="mx-5">
        {sale.items.map((item, index) => (
          <SaleLineRow
            key={item.id}
            item={item}
            originalPrice={oldPrices?.get(item.id)}
            voided={isCancelled}
            isLast={index === sale.items.length - 1}
            qtyColumn={qtyColumn}
          />
        ))}
      </View>

      <View
        accessible
        accessibilityLabel={`${isCancelled ? 'Original total' : 'Total'} ${formatPesos(sale.total)}${
          isCancelled ? ', cancelled' : isCredit ? ', charged to utang' : ''
        }`}
        className="mx-5 mt-2"
      >
        <View className="h-px bg-ink-300" />
        <View className="h-px bg-ink-300 mt-0.5 mb-3" />
        <View className="flex-row items-baseline justify-between">
          <StyledText variant="extrabold" className="label-caps text-ink-500">
            {isCancelled ? 'Original total' : 'Total'}
          </StyledText>
          <MoneyText value={sale.total} size="xl" className={amountClass(isCancelled)} />
        </View>
        {isCredit && !isCancelled && (
          <View className="flex-row items-center mt-1.5">
            <FontAwesome name="book" size={12} color={ICON_COLOR.persimmonStrong} />
            <StyledText variant="medium" className="text-persimmon-700 text-sm ml-1.5">
              Charged to utang. Payments show in the customer ledger.
            </StyledText>
          </View>
        )}
      </View>

      {!isCancelled && <SaleProfitRow items={sale.items} />}
    </>
  );
}
