import { StyledText } from '@/components/elements';
import { memo } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { PriceCorrectionItemRow } from './PriceCorrectionItemRow';

interface PriceCorrectionItemListProps {
  items: { id: number; product_name: string; quantity: number; price: number }[];
  edits: Record<number, string>;
  onChangeEdit: (saleItemId: number, value: string) => void;
  onResetItem: (saleItemId: number) => void;
}

// Card of editable unit prices, one row per sale line.
export const PriceCorrectionItemList = memo(function PriceCorrectionItemList({
  items,
  edits,
  onChangeEdit,
  onResetItem,
}: PriceCorrectionItemListProps) {
  const { t } = useTranslation('corrections');

  return (
    <View className="bg-paper-50 rounded-2xl border border-ink-100 shadow-paper p-4">
      <StyledText variant="extrabold" className="text-cinnamon-500 label-caps">
        {t('pc_items_title')}
      </StyledText>
      <StyledText variant="regular" className="text-ink-500 text-xs mt-0.5 mb-3">
        {t('pc_items_hint', { count: items.length })}
      </StyledText>
      <View className="gap-2.5">
        {items.map((item) => (
          <PriceCorrectionItemRow
            key={item.id}
            item={item}
            editValue={edits[item.id]}
            onChangeEdit={onChangeEdit}
            onResetItem={onResetItem}
          />
        ))}
      </View>
    </View>
  );
});
