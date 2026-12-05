import { withProf } from '@/utils/perf';
import { SafeAreaView } from 'react-native-safe-area-context';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import { useTranslation } from 'react-i18next';
import { Modal } from '@/components/ui';
import { PaymentTermsCard } from '@/components/payables/PaymentTermsCard';
import {
  FORM_CONTENT_STYLE,
  ProductFormFooter,
  ProductFormHeader,
} from '@/components/inventory/products/form';
import {
  SupplierInfoSection,
  SupplierNotesSection,
  SupplierProductsSection,
  SupplierVisitSection,
  useSupplierForm,
} from '@/components/inventory/suppliers';

function AddSupplier() {
  const { t } = useTranslation('inventory');
  const form = useSupplierForm();

  return (
    <SafeAreaView className="flex-1 bg-background" edges={['top']}>
      <ProductFormHeader
        title={t('addSupplier')}
        subtitle={t('supplierFormAddSubtitle')}
        onBack={form.handleBack}
      />

      <KeyboardAwareScrollView
        className="flex-1"
        showsVerticalScrollIndicator={false}
        bottomOffset={96}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={FORM_CONTENT_STYLE}
      >
        <SupplierInfoSection
          control={form.control}
          validateName={form.validateName}
          validatePhone={form.validatePhone}
          validateEmail={form.validateEmail}
          phoneWarning={form.phoneWarning}
        />
        <PaymentTermsCard control={form.control} />
        <SupplierVisitSection control={form.control} />
        <SupplierNotesSection control={form.control} />
        <SupplierProductsSection selectedIds={form.selectedIds} onToggle={form.toggleProduct} />
      </KeyboardAwareScrollView>

      <ProductFormFooter
        submitLabel={t('supplierSave')}
        pendingLabel={t('supplierSaving')}
        blocker={form.blocker}
        isPending={form.isPending}
        onSubmit={form.submit}
        onCancel={form.handleBack}
      />

      <Modal
        visible={form.showDiscardModal}
        onClose={form.cancelDiscard}
        title={t('supplierDiscardTitle')}
        description={t('supplierDiscardBody')}
        variant="warning"
        icon="exclamation-triangle"
        buttons={[
          { text: t('supplierDiscardStay'), style: 'cancel', onPress: form.cancelDiscard },
          { text: t('supplierDiscardConfirm'), style: 'destructive', onPress: form.confirmDiscard },
        ]}
      />
    </SafeAreaView>
  );
}

export default withProf(AddSupplier, 'add-supplier/index');
