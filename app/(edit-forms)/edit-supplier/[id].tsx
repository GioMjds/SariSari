import { withProf } from '@/utils/perf';
import { useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import { useTranslation } from 'react-i18next';
import { Modal } from '@/components/ui';
import { SariMascot } from '@/components/mascot';
import { PaymentTermsCard } from '@/components/payables/PaymentTermsCard';
import { EditDangerZone, ProductNotFound } from '@/components/inventory/edit-product';
import {
  FORM_CONTENT_STYLE,
  ProductFormFooter,
  ProductFormHeader,
} from '@/components/inventory/products/form';
import {
  SupplierInfoSection,
  SupplierLinksSection,
  SupplierNotesSection,
  SupplierProductsSection,
  SupplierVisitSection,
  useSupplierForm,
} from '@/components/inventory/suppliers';

function EditSupplier() {
  const { t } = useTranslation('inventory');
  const { id } = useLocalSearchParams<{ id: string }>();
  const form = useSupplierForm(id);

  if (form.isLoading) {
    return (
      <SafeAreaView className="flex-1 bg-background justify-center items-center">
        <SariMascot state="loading" size={96} accessibilityLabel={t('supplierProductsLoading')} />
      </SafeAreaView>
    );
  }
  if (!form.supplier) {
    return (
      <ProductNotFound
        onBack={form.handleBack}
        title={t('supplierFormNotFoundTitle')}
        body={t('supplierFormNotFoundBody')}
        backLabel={t('supplierFormGoBack')}
      />
    );
  }

  const { supplier } = form;

  return (
    <SafeAreaView className="flex-1 bg-background" edges={['top']}>
      <ProductFormHeader
        title={t('editSupplier')}
        subtitle={supplier.name}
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
        <SupplierProductsSection
          supplierId={supplier.id}
          selectedIds={form.selectedIds}
          onToggle={form.toggleProduct}
        />
        <SupplierLinksSection supplierId={supplier.id} />
        <EditDangerZone
          onDelete={form.openDeleteModal}
          label={t('actionDeleteSupplier')}
          blockedReason={form.deleteBlocked ? t('supplierDeleteBlocked') : undefined}
        />
      </KeyboardAwareScrollView>

      <ProductFormFooter
        submitLabel={t('supplierSaveChanges')}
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

      <Modal
        visible={form.showDeleteModal}
        onClose={form.cancelDelete}
        variant="danger"
        mascot="delete"
        title={t('deleteSupplierTitle')}
        description={`${t('deleteSupplierBody', { name: supplier.name })}\n${t('deleteSupplierWarning')}`}
        buttons={[
          { text: t('cancel', { ns: 'common' }), style: 'cancel', onPress: form.cancelDelete },
          { text: t('deleteSupplierConfirm'), style: 'destructive', onPress: form.confirmDelete },
        ]}
        loading={form.isDeleting}
      />
    </SafeAreaView>
  );
}

export default withProf(EditSupplier, 'edit-supplier/[id]');
