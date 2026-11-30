import { ProductFormHeader } from '@/components/inventory/products/form';
import {
  SaleCorrectionAuditFields,
  SaleCorrectionBlocked,
  SaleCorrectionReasonPicker,
  SaleCorrectionSkeleton,
  SaleCorrectionSubmitBar,
  SaleCorrectionSummary,
  useSaleCorrection,
} from '@/components/sales/sale-correction';
import { Modal } from '@/components/ui';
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

function SaleCorrectionScreen() {
  const { id, mode } = useLocalSearchParams<{ id: string; mode?: string }>();
  const c = useSaleCorrection(id, mode);
  const insets = useSafeAreaInsets();
  const { t } = useTranslation('corrections');
  const { t: tc } = useTranslation('common');
  const { sale } = c;

  const header = (
    <ProductFormHeader
      title={t(c.isVoid ? 'kind_void' : 'kind_refund')}
      subtitle={sale ? c.subtitle : undefined}
      onBack={c.handleBack}
    />
  );

  if (c.isLoading || c.notFound || c.blocked || !sale) {
    return (
      <SafeAreaView className="flex-1 bg-background" edges={['top', 'bottom']}>
        {header}
        {c.isLoading ? (
          <View className={CONTENT}>
            <SaleCorrectionSkeleton />
          </View>
        ) : (
          <SaleCorrectionBlocked
            reason={c.blocked}
            windowHours={c.windowHours}
            onBack={c.discard}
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
          <SaleCorrectionSummary sale={sale} mode={c.mode} />
          <SaleCorrectionReasonPicker control={c.control} mode={c.mode} />
          <SaleCorrectionAuditFields control={c.control} />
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
              mode={c.mode}
              amount={sale.total}
              isPending={c.isProcessing}
              disabled={false}
              error={c.rootError}
              onPress={c.submit}
            />
          </View>
        </View>
      </KeyboardStickyView>

      {IS_IOS ? (
        <KeyboardToolbar theme={KEYBOARD_TOOLBAR_THEME} doneText={tc('done')} />
      ) : null}

      <Modal
        visible={c.showDiscard}
        useNativeModal={false}
        onClose={() => c.setShowDiscard(false)}
        title={t('sc_discard_title')}
        description={t('sc_discard_body')}
        variant="warning"
        buttons={[
          {
            text: t('sc_discard_keep'),
            style: 'cancel',
            onPress: () => c.setShowDiscard(false),
          },
          { text: t('sc_discard_confirm'), style: 'destructive', onPress: c.discard },
        ]}
      />
    </SafeAreaView>
  );
}

export default withProf(SaleCorrectionScreen, 'sale-correction/[id]');
