import {
  useRecordDigitalTransaction,
  useWallets,
} from '@/hooks/useDigitalServices';
import { computeDigitalEffect, suggestServiceFee } from '@/lib/digitalServices';
import { tryParsePesosInput } from '@/lib/money';
import type {
  DigitalTransactionType,
  NewDigitalTransaction,
} from '@/types/digitalServices.types';
import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import { errorMessage } from './eServicesFormat';
import { useDiscardGuard } from './useDiscardGuard';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';

export const TYPE_OPTIONS: {
  value: DigitalTransactionType;
  labelKey: string;
  amountKey: string;
}[] = [
  { value: 'cash_in', labelKey: 'typeCashIn', amountKey: 'amountCashIn' },
  { value: 'cash_out', labelKey: 'typeCashOut', amountKey: 'amountCashOut' },
  { value: 'eload', labelKey: 'typeEload', amountKey: 'amountEload' },
  {
    value: 'replenish',
    labelKey: 'typeReplenishShort',
    amountKey: 'amountReplenish',
  },
  {
    value: 'adjustment',
    labelKey: 'typeAdjustShort',
    amountKey: 'amountAdjustment',
  },
];

export type RecordField = 'wallet' | 'amount' | 'phone' | 'proof';

export function useRecordEServiceForm(initialType: DigitalTransactionType) {
  const { t } = useTranslation('eServices');
  const router = useRouter();
  const walletsQuery = useWallets();
  const record = useRecordDigitalTransaction();
  const wallets = walletsQuery.data ?? [];

  const [type, setType] = useState<DigitalTransactionType>(
    TYPE_OPTIONS.some((o) => o.value === initialType) ? initialType : 'cash_in',
  );
  const [walletId, setWalletId] = useState<number | null>(null);
  const [network, setNetwork] = useState<string | null>(null);
  const [amountStr, setAmountStr] = useState('');
  const [feeStr, setFeeStr] = useState('');
  const [feeTouched, setFeeTouched] = useState(false);
  const [fromDrawer, setFromDrawer] = useState(true);
  const [removeFloat, setRemoveFloat] = useState(false);
  const [phone, setPhone] = useState('');
  const [reference, setReference] = useState('');
  const [proofUri, setProofUri] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [errorField, setErrorField] = useState<RecordField | null>(null);
  // Bumps on every failed check so the screen scrolls even when the same field fails twice.
  const [errorTick, setErrorTick] = useState(0);
  const markSaved = useDiscardGuard(
    !!(amountStr || phone || reference || proofUri || note),
  );

  // Default to the first wallet until the owner picks one.
  const selectedWalletId = walletId ?? wallets[0]?.id ?? null;
  const amount = Math.round(tryParsePesosInput(amountStr));
  const showFee = type !== 'replenish' && type !== 'adjustment';
  const proofRequired = type === 'cash_in' || type === 'cash_out';
  const amountLabel = t(
    TYPE_OPTIONS.find((o) => o.value === type)?.amountKey ?? 'amountCashIn',
  );

  const fail = (field: RecordField | null, message: string) => {
    setError(message);
    setErrorField(field);
    setErrorTick((n) => n + 1);
  };

  const clearField = (field: RecordField) => {
    if (errorField !== field) return;
    setError(null);
    setErrorField(null);
  };

  const setSuggestedFee = (next: DigitalTransactionType, value: number) => {
    if (feeTouched) return;
    const suggested = suggestServiceFee(next, value);
    setFeeStr(suggested > 0 ? String(suggested) : '');
  };

  const changeAmount = (value: string) => {
    setAmountStr(value);
    clearField('amount');
    setSuggestedFee(type, Math.round(tryParsePesosInput(value)));
  };

  const changeType = (next: DigitalTransactionType) => {
    setType(next);
    setError(null);
    setSuggestedFee(next, amount);
  };

  const changeFee = (value: string) => {
    setFeeTouched(true);
    setFeeStr(value);
  };

  const pickProof = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.6,
    });
    const uri = result.canceled ? undefined : result.assets[0]?.uri;
    if (uri) {
      setProofUri(uri);
      clearField('proof');
    }
  };

  const changePhone = (value: string) => {
    setPhone(value);
    clearField('phone');
  };

  const draft = useMemo((): NewDigitalTransaction | null => {
    if (selectedWalletId === null || amount <= 0) return null;
    const base: NewDigitalTransaction = {
      walletId: selectedWalletId,
      transactionType: type,
      principalAmount: amount as NewDigitalTransaction['principalAmount'],
      referenceNumber: reference,
      customerPhone: phone,
      proofUri,
      network,
      note,
    };
    if (type === 'adjustment') {
      return { ...base, adjustmentDelta: removeFloat ? -amount : amount };
    }
    if (type === 'replenish') return { ...base, fundedFromDrawer: fromDrawer };
    return {
      ...base,
      serviceFee: Math.round(
        tryParsePesosInput(feeStr),
      ) as NewDigitalTransaction['principalAmount'],
    };
  }, [
    selectedWalletId,
    amount,
    type,
    reference,
    phone,
    proofUri,
    network,
    note,
    removeFloat,
    fromDrawer,
    feeStr,
  ]);

  const preview = useMemo(() => {
    if (!draft) return null;
    try {
      return computeDigitalEffect(draft);
    } catch {
      return null;
    }
  }, [draft]);

  const submit = async () => {
    if (selectedWalletId === null) return fail('wallet', t('addWalletFirst'));
    if (!draft) return fail('amount', t('modalNeedAmount'));
    if (showFee && !phone.trim()) return fail('phone', t('modalNeedPhone'));
    if (proofRequired && !proofUri) return fail('proof', t('modalNeedProof'));
    setError(null);
    setErrorField(null);
    try {
      await record.mutateAsync(draft);
      markSaved();
      router.back();
    } catch (e) {
      fail(null, errorMessage(e, t, 'modalSaveFailed'));
    }
  };

  return {
    wallets,
    walletsLoading: walletsQuery.isLoading,
    type,
    changeType,
    selectedWalletId,
    setWalletId,
    network,
    setNetwork,
    amountStr,
    changeAmount,
    amountLabel,
    feeStr,
    changeFee,
    showFee,
    fromDrawer,
    setFromDrawer,
    removeFloat,
    setRemoveFloat,
    phone,
    changePhone,
    reference,
    setReference,
    proofUri,
    setProofUri,
    pickProof,
    proofRequired,
    note,
    setNote,
    preview,
    error,
    errorField,
    errorTick,
    isPending: record.isPending,
    submit,
    goBack: router.back,
  };
}
