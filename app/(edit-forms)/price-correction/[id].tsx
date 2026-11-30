import { ProductFormHeader } from '@/components/inventory/products/form';
import {
  PriceCorrectionItemList,
  PriceCorrectionSummaryCard,
  usePriceCorrectionForm,
} from '@/components/sales/price-correction';
import {
  SaleCorrectionAuditFields,
  SaleCorrectionBlocked,
  SaleCorrectionReasonPicker,
  SaleCorrectionSkeleton,
  SaleCorrectionSubmitBar,
} from '@/components/sales/sale-correction';
import { Modal } from '@/components/ui';
import { formatPesos } from '@/lib/money';
import { KEYBOARD_TOOLBAR_THEME } from '@/lib/theme';
import { withProf } from '@/utils/perf';
import { useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Platform, View } from 'react-native';
import {
  KeyboardAwareScrollView,
  KeyboardStickyView,
  KeyboardToolbar,
} from 'react-native-keyboard-controller';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

const IS_IOS = Platform.OS === 'ios';
const CONTENT = 'w-full max-w-[560px] self-center';

function PriceCorrectionScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const f = usePriceCorrectionForm(id);
  const insets = useSafeAreaInsets();
  const { t } = useTranslation('corrections');
  const { t: tc } = useTranslation('common');
  const { sale } = f;

  const header = (
    <ProductFormHeader
      title={t('pc_title')}
      subtitle={sale ? f.subtitle : undefined}
      onBack={f.handleBack}
    />
  );

  if (f.isLoading || f.notFound || f.blocked || !sale) {
    return (
      <SafeAreaView className="flex-1 bg-background" edges={['top', 'bottom']}>
        {header}
        {f.isLoading ? (
          <View className={CONTENT}>
            <SaleCorrectionSkeleton />
          </View>
        ) : (
          <SaleCorrectionBlocked
            reason={f.blocked ? 'cancelled' : null}
            windowHours={0}
            onBack={f.discard}
          />
        )}
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-background" edges={['top']}>
      {header}

      <KeyboardAwareScrollView
        className="flex-1"
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
        bottomOffset={64}
        contentContainerStyle={{ paddingBottom: 24 }}
      >
        <View className={`${CONTENT} px-4 pt-4 gap-3`}>
          <PriceCorrectionSummaryCard
            originalTotal={f.originalTotal}
            updatedTotal={f.updatedTotal}
            totalDelta={f.totalDelta}
            paymentType={sale.payment_type}
            customerName={sale.customer_name}
          />
          <PriceCorrectionItemList
            items={sale.items}
            edits={f.edits}
            onChangeEdit={f.handleEditChange}
            onResetItem={f.handleResetItem}
          />
          <SaleCorrectionReasonPicker control={f.control} mode="price" />
          <SaleCorrectionAuditFields control={f.control} />
        </View>
      </KeyboardAwareScrollView>

      {/* On iOS the toolbar owns the keyboard edge; Done reveals the bar. */}
      <KeyboardStickyView enabled={!IS_IOS} offset={{ opened: insets.bottom }}>
        <View
          className="px-4 pt-3 bg-paper-50 border-t border-ink-100"
          style={{ paddingBottom: insets.bottom + 12 }}
        >
          <View className={CONTENT}>
            <SaleCorrectionSubmitBar
              mode="price"
              amount={f.updatedTotal}
              label={
                f.hasEdits
                  ? t('pc_cta_save', { amount: formatPesos(f.updatedTotal) })
                  : t('pc_cta_idle')
              }
              isPending={f.isProcessing}
              disabled={!f.hasEdits}
              error={f.rootError}
              onPress={f.submit}
            />
          </View>
        </View>
      </KeyboardStickyView>

      {IS_IOS ? (
        <KeyboardToolbar theme={KEYBOARD_TOOLBAR_THEME} doneText={tc('done')} />
      ) : null}

      <Modal
        visible={f.showDiscard}
        useNativeModal={false}
        onClose={() => f.setShowDiscard(false)}
        title={t('sc_discard_title')}
        description={t('pc_discard_body')}
        variant="warning"
        buttons={[
          {
            text: t('sc_discard_keep'),
            style: 'cancel',
            onPress: () => f.setShowDiscard(false),
          },
          { text: t('sc_discard_confirm'), style: 'destructive', onPress: f.discard },
        ]}
      />
    </SafeAreaView>
  );
}

export default withProf(PriceCorrectionScreen, 'price-correction/[id]');
