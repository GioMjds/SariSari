import { StyledText } from '@/components/elements';
import { MoneyText, ReceiptHeroMeta, StatusStamp } from '@/components/ui';
import { formatPesos } from '@/lib/money';
import { SaleWithItems } from '@/types';
import type { SaleCorrection } from '@/types/corrections.types';
import { formatReceiptRef, getCancelledKind, parseStoredTimestamp } from '@/utils';
import { FontAwesome } from '@expo/vector-icons';
import { format, isToday, isYesterday } from 'date-fns';
import { View } from 'react-native';
import { SaleCancelledNotice } from './SaleCancelledNotice';
import { SaleCustomerRow } from './SaleCustomerRow';
import { SalePriceFixNotice } from './SalePriceFixNotice';
import { amountClass, getSaleStatus } from './saleStatus';

interface SaleDetailsHeroProps {
  sale: SaleWithItems;
  /** Latest correction on this sale, used to explain a void, refund or price fix. */
  correction?: SaleCorrection | undefined;
  onOpenCustomer?: (() => void) | undefined;
}

const dayLabel = (d: Date) =>
  isToday(d) ? 'Today' : isYesterday(d) ? 'Yesterday' : format(d, 'EEE, MMM d');

// Top of the resibo: amount, status, correction notice, buyer, and meta rows.
export function SaleDetailsHero({ sale, correction, onOpenCustomer }: SaleDetailsHeroProps) {
  const ts = parseStoredTimestamp(sale.timestamp) || new Date();
  const customerName = sale.customer_name?.trim();
  const status = getSaleStatus(sale, customerName);
  const cancelled = getCancelledKind(sale);
  const priceFix = !cancelled && correction?.kind === 'price_correction' ? correction : null;
  const lines = sale.items.length;
  const pieces = sale.items.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <>
      <View
        accessible
        accessibilityRole="header"
        accessibilityLabel={`${formatPesos(sale.total)}. ${status.text}. ${format(ts, 'EEEE, MMMM d, yyyy, h:mm a')}`}
        className="px-5 pt-6 pb-4"
      >
        <View className="flex-row items-center justify-between">
          <StyledText variant="medium" className="text-sm text-ink-500 flex-1 pr-3">
            {status.totalLabel}
          </StyledText>
          <StatusStamp label={status.stampLabel} tone={status.stampTone} size="md" rotate={status.stampRotate} />
        </View>
        {/* Full width so five-digit totals fit on small phones without truncating. */}
        <MoneyText
          value={sale.total}
          size="display"
          className={`mt-2 ${amountClass(status.voided)}`}
        />
        <View className="flex-row items-center mt-3">
          <FontAwesome name={status.icon} size={14} color={status.iconColor} />
          <StyledText variant="extrabold" className={`text-sm ml-2 flex-1 ${status.textClass}`}>
            {status.text}
          </StyledText>
        </View>
        <StyledText variant="regular" className="text-ink-500 text-sm mt-1">
          {dayLabel(ts)} · {format(ts, 'h:mm a')}
        </StyledText>
      </View>

      {cancelled && (
        <SaleCancelledNotice note={cancelled.note} cancelledAt={sale.cancelled_at} correction={correction} />
      )}
      {priceFix && <SalePriceFixNotice correction={priceFix} />}
      {customerName ? (
        <SaleCustomerRow name={customerName} isCredit={sale.payment_type === 'credit'} onPress={onOpenCustomer} />
      ) : null}

      <ReceiptHeroMeta
        caps={false}
        rows={[
          { label: 'Ref No.', value: formatReceiptRef(sale.id) },
          { label: 'Date', value: format(ts, 'MMM d, yyyy · h:mm a') },
          {
            label: 'Items',
            value: `${lines} ${lines === 1 ? 'line' : 'lines'} · ${pieces} ${pieces === 1 ? 'pc' : 'pcs'}`,
          },
        ]}
      />
    </>
  );
}
