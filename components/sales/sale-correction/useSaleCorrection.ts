import { useGetSale, useProfile, useRefundSale, useVoidSale } from '@/hooks';
import { useAppSetting } from '@/hooks/useAppSetting';
import { useOwnerPinGuard } from '@/hooks/useOwnerPinGuard';
import { parseSaleId } from '@/components/sales/sale-details';
import type {
  PriceCorrectionReasonCode,
  RefundReasonCode,
  VoidReasonCode,
} from '@/types/corrections.types';
import { formatReceiptRef, getCancelledKind, parseStoredTimestamp } from '@/utils';
import { format } from 'date-fns';
import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import type { CorrectionMode } from './correctionImpact';

const DEFAULT_WINDOW_HOURS = 24;
const MS_PER_HOUR = 36e5;

export type CorrectionReason =
  | VoidReasonCode
  | RefundReasonCode
  | PriceCorrectionReasonCode;

export interface SaleCorrectionFormData {
  reason: CorrectionReason;
  witness: string;
  note: string;
}

export type CorrectionBlock = 'cancelled' | 'window' | null;

const DEFAULT_REASON = {
  void: 'customer_changed_mind',
  refund: 'returned_damaged',
} as const satisfies Record<CorrectionMode, CorrectionReason>;

// Owns data, form state and the PIN-guarded submit for the void / refund screen so the route only renders.
export function useSaleCorrection(
  rawId: string | string[] | undefined,
  rawMode: string | string[] | undefined,
) {
  const router = useRouter();
  const { t } = useTranslation('corrections');

  const parsedId = parseSaleId(rawId);
  // Id 0 matches no row, so a bad param resolves to "not found" without a branch around the hooks.
  const saleId = parsedId ?? 0;
  const mode: CorrectionMode =
    (Array.isArray(rawMode) ? rawMode[0] : rawMode) === 'void'
      ? 'void'
      : 'refund';
  const isVoid = mode === 'void';

  const { data: sale, isLoading: saleLoading, isError } = useGetSale(saleId);
  const { value: windowSetting, isLoading: settingLoading } =
    useAppSetting('void_window_hours');
  const { profile } = useProfile();
  const voidSaleMutation = useVoidSale();
  const refundSaleMutation = useRefundSale();
  const { runWithPinGuard } = useOwnerPinGuard();

  const [showDiscard, setShowDiscard] = useState(false);

  const {
    control,
    handleSubmit,
    setError,
    clearErrors,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<SaleCorrectionFormData>({
    mode: 'onTouched',
    defaultValues: { reason: DEFAULT_REASON[mode], witness: '', note: '' },
  });

  const isLoading = saleLoading || settingLoading;
  const windowHours = Number(windowSetting) || DEFAULT_WINDOW_HOURS;

  // An unreadable timestamp closes the window, so an unknown-age sale is never corrected.
  const saleTime = parseStoredTimestamp(sale?.timestamp)?.getTime();
  const windowOpen =
    saleTime !== undefined && (Date.now() - saleTime) / MS_PER_HOUR <= windowHours;

  // The Fix sheet checks this too, but a deep link skips the sheet.
  const blocked: CorrectionBlock =
    !sale || isLoading
      ? null
      : getCancelledKind(sale)
        ? 'cancelled'
        : !windowOpen
          ? 'window'
          : null;
  const notFound = parsedId === null || (!isLoading && (!sale || isError));

  const refLabel = formatReceiptRef(saleId);
  const saleAt = parseStoredTimestamp(sale?.timestamp);
  const subtitle = saleAt
    ? `Resibo ${refLabel} · ${format(saleAt, 'MMM d, h:mm a')}`
    : `Resibo ${refLabel}`;

  const isProcessing =
    isSubmitting || voidSaleMutation.isPending || refundSaleMutation.isPending;

  const handleBack = useCallback(() => {
    Haptics.selectionAsync().catch(() => {});
    if (isDirty && !isProcessing) setShowDiscard(true);
    else router.back();
  }, [isDirty, isProcessing, router]);

  const discard = useCallback(() => {
    setShowDiscard(false);
    router.back();
  }, [router]);

  // Names the real cause so the owner knows whether to retry, wait or call the bookkeeper.
  const messageFor = (err: unknown) => {
    const name = err instanceof Error ? err.name : '';
    if (name === 'SaleAlreadyCancelledError') return t('sc_blocked_cancelled');
    if (name === 'SaleLockedError') return t('session_closed');
    if (name === 'VoidWindowExceededError')
      return t('void_window_locked', { hours: windowHours });
    return err instanceof Error && err.message
      ? err.message
      : t('sc_error_unknown');
  };

  const onSubmit = async (data: SaleCorrectionFormData) => {
    clearErrors('root');
    await runWithPinGuard({
      actionId: isVoid ? 'sale_void' : 'sale_refund',
      title: isVoid ? 'Authorize Void Sale' : 'Authorize Refund',
      actionDescription: `${isVoid ? 'Void' : 'Refund'} for Sale #${saleId}`,
      onApproved: async () => {
        console.log('[FIXDBG] sale-correction onApproved', mode, saleId);
        const actorUser = profile?.ownerName?.trim() || 'owner';
        const noteTrimmed = data.note.trim();
        const notePayload = noteTrimmed ? { note: noteTrimmed } : {};

        try {
          if (isVoid) {
            await voidSaleMutation.mutateAsync({
              saleId,
              actorUser,
              witnessUser: data.witness.trim(),
              reasonCode: data.reason as VoidReasonCode,
              ...notePayload,
            });
          } else {
            await refundSaleMutation.mutateAsync({
              saleId,
              actorUser,
              witnessUser: data.witness.trim(),
              reasonCode: data.reason as RefundReasonCode,
              ...notePayload,
            });
          }

          console.log('[FIXDBG] sale-correction saved, going back');
          Haptics.notificationAsync(
            Haptics.NotificationFeedbackType.Success,
          ).catch(() => {});
          router.back();
        } catch (err: unknown) {
          console.log('[FIXDBG] sale-correction failed', String(err));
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
    mode,
    isVoid,
    sale,
    subtitle,
    isLoading,
    notFound,
    blocked,
    windowHours,
    isProcessing,
    rootError: errors.root?.message,
    showDiscard,
    setShowDiscard,
    handleBack,
    discard,
    submit: handleSubmit(onSubmit, () =>
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(
        () => {},
      ),
    ),
  };
}
