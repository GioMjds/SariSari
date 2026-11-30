import { useCorrectSalePrice, useGetSale, useProfile } from '@/hooks';
import { useOwnerPinGuard } from '@/hooks/useOwnerPinGuard';
import { parseSaleId } from '@/components/sales/sale-details';
import type { SaleCorrectionFormData } from '@/components/sales/sale-correction';
import { tryParsePesosInput } from '@/lib/money';
import { formatReceiptRef, parseStoredTimestamp, soldQty } from '@/utils';
import { format } from 'date-fns';
import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';

export type PriceCorrectionFormData = SaleCorrectionFormData;

const hasValue = (v: string | undefined): v is string =>
  v !== undefined && v.trim() !== '';

// Owns data, per-line price edits, form state and the PIN-guarded save for the price-correction screen.
export function usePriceCorrectionForm(
  rawId: string | string[] | undefined,
) {
  const router = useRouter();
  const { t } = useTranslation('corrections');
  const parsedId = parseSaleId(rawId);
  // Id 0 matches no row, so a bad param resolves to "not found".
  const saleId = parsedId ?? 0;

  const { data: sale, isLoading, isError } = useGetSale(saleId);
  const { profile } = useProfile();
  const correctSalePriceMutation = useCorrectSalePrice();
  const { runWithPinGuard } = useOwnerPinGuard();

  const [edits, setEdits] = useState<Record<number, string>>({});
  const [showDiscard, setShowDiscard] = useState(false);

  const {
    control,
    handleSubmit,
    setError,
    clearErrors,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<PriceCorrectionFormData>({
    mode: 'onTouched',
    defaultValues: { reason: 'misprinted_price', witness: '', note: '' },
  });

  const handleEditChange = useCallback(
    (saleItemId: number, value: string) => {
      clearErrors('root');
      setEdits((prev) => ({ ...prev, [saleItemId]: value }));
    },
    [clearErrors],
  );

  const handleResetItem = useCallback(
    (saleItemId: number) => {
      Haptics.selectionAsync().catch(() => {});
      clearErrors('root');
      setEdits((prev) => {
        const next = { ...prev };
        delete next[saleItemId];
        return next;
      });
    },
    [clearErrors],
  );

  const originalTotal = sale?.total ?? 0;

  // Only valid, positive edits move the total; invalid ones keep the original price.
  const updatedTotal = useMemo(() => {
    if (!sale?.items) return 0;
    return sale.items.reduce((sum, item) => {
      const v = edits[item.id];
      const parsed = hasValue(v) ? tryParsePesosInput(v) : 0;
      return sum + (parsed > 0 ? parsed : item.price) * soldQty(item);
    }, 0);
  }, [sale?.items, edits]);
  const totalDelta = updatedTotal - originalTotal;

  const hasEdits = Object.values(edits).some(hasValue);
  const isFormDirty = hasEdits || isDirty;
  const isProcessing = isSubmitting || correctSalePriceMutation.isPending;

  const handleBack = useCallback(() => {
    Haptics.selectionAsync().catch(() => {});
    if (isFormDirty && !isProcessing) setShowDiscard(true);
    else router.back();
  }, [isFormDirty, isProcessing, router]);

  const discard = useCallback(() => {
    setShowDiscard(false);
    router.back();
  }, [router]);

  const refLabel = formatReceiptRef(saleId);
  const saleAt = parseStoredTimestamp(sale?.timestamp);
  const subtitle = saleAt
    ? `Resibo ${refLabel} · ${format(saleAt, 'MMM d, h:mm a')}`
    : `Resibo ${refLabel}`;

  const blocked = !!sale?.cancelled_at;
  const notFound = parsedId === null || (!isLoading && (!sale || isError));

  const messageFor = (err: unknown) => {
    const name = err instanceof Error ? err.name : '';
    if (name === 'SaleAlreadyCancelledError') return t('sc_blocked_cancelled');
    if (name === 'SaleLockedError') return t('session_closed');
    return err instanceof Error && err.message
      ? err.message
      : t('pc_error_unknown');
  };

  const onSubmit = async (data: PriceCorrectionFormData) => {
    clearErrors('root');
    const priceChanges: { saleItemId: number; newPrice: number }[] = [];
    const invalidItems: string[] = [];

    for (const item of sale?.items ?? []) {
      const v = edits[item.id];
      if (!hasValue(v)) continue;
      const parsed = tryParsePesosInput(v);
      if (!(parsed > 0)) invalidItems.push(item.product_name);
      else if (parsed !== item.price)
        priceChanges.push({ saleItemId: item.id, newPrice: parsed });
    }

    if (invalidItems.length > 0 || priceChanges.length === 0) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(
        () => {},
      );
      setError('root', {
        type: 'manual',
        message:
          invalidItems.length > 0
            ? t('pc_error_invalid', { items: invalidItems.join(', ') })
            : t('pc_error_no_change'),
      });
      return;
    }

    const actorUser = profile?.ownerName?.trim() || 'owner';
    const noteTrimmed = data.note.trim();

    await runWithPinGuard({
      actionId: 'sale_price_correction',
      title: 'Authorize Price Correction',
      actionDescription: `Correct prices for Sale #${saleId}`,
      onApproved: async () => {
        console.log('[FIXDBG] price-correction onApproved', saleId);
        try {
          await correctSalePriceMutation.mutateAsync({
            saleId,
            actorUser,
            witnessUser: data.witness.trim(),
            reasonCode: data.reason as 'misprinted_price' | 'shelf_price_changed',
            priceChanges,
            ...(noteTrimmed ? { note: noteTrimmed } : {}),
          });

          console.log('[FIXDBG] price-correction saved, going back');
          Haptics.notificationAsync(
            Haptics.NotificationFeedbackType.Success,
          ).catch(() => {});
          router.back();
        } catch (err: unknown) {
          console.log('[FIXDBG] price-correction failed', String(err));
          Haptics.notificationAsync(
            Haptics.NotificationFeedbackType.Error,
          ).catch(() => {});
          setError('root', { type: 'manual', message: messageFor(err) });
        }
      },
    });
  };

  return {
    control,
    sale,
    subtitle,
    isLoading,
    notFound,
    blocked,
    edits,
    hasEdits,
    originalTotal,
    updatedTotal,
    totalDelta,
    isProcessing,
    rootError: errors.root?.message,
    showDiscard,
    setShowDiscard,
    handleEditChange,
    handleResetItem,
    handleBack,
    discard,
    submit: handleSubmit(onSubmit, () =>
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(
        () => {},
      ),
    ),
  };
}
