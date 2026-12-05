import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { type NavigationAction, useNavigation, usePreventRemove } from '@react-navigation/native';
import { router } from 'expo-router';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { useGetSupplier, useSupplierHasHistory, useSuppliers } from '@/hooks/useSuppliers';
import { useProducts } from '@/hooks/useProducts';
import { useOwnerPinGuard } from '@/hooks/useOwnerPinGuard';
import { MAX_TERMS_DAYS, isValidTerms, parseTermsDays } from '@/components/payables/paymentTerms';
import {
  SUPPLIER_FORM_DEFAULTS,
  type SupplierFormData,
  findPhoneDuplicate,
  idsChanged,
  isValidEmail,
  isValidPhone,
  supplierNameIssue,
  toSupplierFormValues,
} from './supplierFormRules';

/** Drives both supplier forms: add when id is missing, edit when it is given. */
export function useSupplierForm(id?: string) {
  const { t } = useTranslation('inventory');
  const isEdit = !!id;

  const {
    getAllSuppliersQuery,
    insertSupplierMutation,
    updateSupplierMutation,
    deleteSupplierMutation,
  } = useSuppliers();
  const { data: supplier, isLoading } = useGetSupplier(id ?? '');
  const { getAllProductsQuery } = useProducts();
  const { runWithPinGuard } = useOwnerPinGuard();

  const values = useMemo(
    () => (supplier ? toSupplierFormValues(supplier) : SUPPLIER_FORM_DEFAULTS),
    [supplier],
  );

  const {
    control,
    handleSubmit,
    watch,
    formState: { isDirty },
  } = useForm<SupplierFormData>({
    mode: 'onTouched',
    defaultValues: values,
    values,
    // A background refetch must not wipe what the user already typed.
    resetOptions: { keepDirtyValues: true, keepDirty: true },
  });

  // Seed the linked products once; later product refetches keep the user's picks.
  const [initialIds, setInitialIds] = useState<number[]>([]);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const seeded = useRef(!isEdit);
  useEffect(() => {
    if (seeded.current || !getAllProductsQuery.data) return;
    seeded.current = true;
    const ids = getAllProductsQuery.data.filter((p) => p.supplier_id === id).map((p) => p.id);
    setInitialIds(ids);
    setSelectedIds(ids);
  }, [getAllProductsQuery.data, id]);

  const toggleProduct = useCallback((productId: number) => {
    setSelectedIds((prev) =>
      prev.includes(productId) ? prev.filter((p) => p !== productId) : [...prev, productId],
    );
  }, []);

  const suppliers = useMemo(() => getAllSuppliersQuery.data ?? [], [getAllSuppliersQuery.data]);
  const nameMessage = useCallback(
    (name: string) => {
      const issue = supplierNameIssue(name, suppliers, id);
      return issue === 'blank'
        ? t('supplierNameBlank')
        : issue === 'duplicate'
          ? t('supplierNameDuplicate')
          : null;
    },
    [suppliers, id, t],
  );
  const validateName = useCallback((v: string) => nameMessage(v) ?? true, [nameMessage]);
  const validatePhone = useCallback(
    (v: string) => isValidPhone(v) || t('supplierPhoneInvalid'),
    [t],
  );
  const validateEmail = useCallback(
    (v: string) => isValidEmail(v) || t('supplierEmailInvalid'),
    [t],
  );

  const dirty = isDirty || idsChanged(selectedIds, initialIds);
  // watch, not useWatch: useWatch stays on the empty defaults when the supplier loads later.
  const [name, phone, email, terms] = watch(['name', 'contact', 'email', 'terms']);
  const blocker =
    isEdit && !dirty
      ? t('supplierBlockerNoChanges')
      : (nameMessage(name) ??
        (isValidPhone(phone) ? null : t('supplierPhoneInvalid')) ??
        (isValidEmail(email) ? null : t('supplierEmailInvalid')) ??
        (isValidTerms(terms) ? null : t('paymentTermsTooLong', { ns: 'receiving', max: MAX_TERMS_DAYS })));
  const duplicatePhoneOwner = findPhoneDuplicate(phone, suppliers, id);
  const phoneWarning = duplicatePhoneOwner
    ? t('supplierPhoneDuplicate', { name: duplicatePhoneOwner })
    : undefined;

  // Money and empties records reference the supplier, so the database refuses the delete.
  const { data: hasHistory } = useSupplierHasHistory(id ?? '');

  const navigation = useNavigation();
  const leaving = useRef(false);
  const pendingLeave = useRef<NavigationAction | null>(null);
  const [showDiscardModal, setShowDiscardModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);

  // Guards every exit path: header back, Android back, and the iOS edge swipe.
  usePreventRemove(dirty, ({ data }) => {
    if (leaving.current) {
      navigation.dispatch(data.action);
      return;
    }
    pendingLeave.current = data.action;
    setShowDiscardModal(true);
  });

  const submit = handleSubmit(async (data) => {
    const patch = {
      name: data.name.trim(),
      contact: data.contact.trim() || null,
      email: data.email.trim().toLowerCase() || null,
      notes: data.notes.trim() || null,
      paymentTermsDays: parseTermsDays(data.terms),
      visitDays: data.visitDays || null,
    };
    try {
      if (id) {
        await updateSupplierMutation.mutateAsync({ id, patch, productIds: selectedIds });
        leaving.current = true;
        router.back();
      } else {
        const created = await insertSupplierMutation.mutateAsync({
          ...patch,
          productIds: selectedIds,
        });
        leaving.current = true;
        router.replace({
          pathname: '/(tabs)/inventory/products',
          params: { supplier: created?.id },
        });
      }
    } catch {
      // The mutation's own error handler already shows the toast.
    }
  });

  const confirmDelete = async () => {
    if (!supplier) return;
    setShowDeleteModal(false);
    await runWithPinGuard({
      actionId: 'supplier_delete',
      title: t('logPinTitle'),
      actionDescription: t('supplierDeletePinBody', { name: supplier.name }),
      onApproved: async () => {
        try {
          await deleteSupplierMutation.mutateAsync(supplier.id);
          leaving.current = true;
          router.back();
        } catch {
          // The mutation's own error handler already shows the toast.
        }
      },
    });
  };

  return {
    isEdit,
    supplier,
    isLoading: isEdit && isLoading,
    control,
    validateName,
    validatePhone,
    validateEmail,
    phoneWarning,
    blocker,
    deleteBlocked: !!hasHistory,
    isPending: insertSupplierMutation.isPending || updateSupplierMutation.isPending,
    submit,
    handleBack: router.back,
    selectedIds,
    toggleProduct,
    showDiscardModal,
    cancelDiscard: () => setShowDiscardModal(false),
    confirmDiscard: () => {
      setShowDiscardModal(false);
      if (pendingLeave.current) navigation.dispatch(pendingLeave.current);
    },
    showDeleteModal,
    isDeleting: deleteSupplierMutation.isPending,
    openDeleteModal: () => setShowDeleteModal(true),
    cancelDelete: () => setShowDeleteModal(false),
    confirmDelete,
  };
}
