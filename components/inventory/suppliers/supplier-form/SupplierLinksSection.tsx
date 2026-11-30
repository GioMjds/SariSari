import { Pressable, View } from 'react-native';
import { FontAwesome } from '@expo/vector-icons';
import { type Href, router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { StyledText } from '@/components/elements';
import { SectionCard } from '@/components/inventory/products/form';
import { ICON_COLOR } from '@/lib/theme';

interface SupplierLinksSectionProps {
  supplierId: string;
}

/** Shortcuts to ledgers kept per supplier; edit mode only. */
export function SupplierLinksSection({ supplierId }: SupplierLinksSectionProps) {
  const { t } = useTranslation('inventory');
  const emptiesLabel = t('emptiesLink', { ns: 'receiving' });
  return (
    <SectionCard title={t('supplierSectionRecords')} hint={t('supplierSectionRecordsHint')}>
      <Pressable
        onPress={() => router.push(`/(edit-forms)/supplier-empties/${supplierId}` as Href)}
        accessibilityRole="link"
        accessibilityLabel={emptiesLabel}
        className="min-h-[52px] px-3 rounded-xl flex-row items-center border border-paper-300 bg-paper-100 active:bg-paper-200"
      >
        <View className="w-9 h-9 rounded-full bg-cinnamon-50 items-center justify-center">
          <FontAwesome name="recycle" size={15} color={ICON_COLOR.cinnamon} />
        </View>
        <StyledText variant="semibold" className="flex-1 text-ink-900 text-base ml-3">
          {emptiesLabel}
        </StyledText>
        <FontAwesome name="chevron-right" size={12} color={ICON_COLOR.inkMuted} />
      </Pressable>
    </SectionCard>
  );
}
