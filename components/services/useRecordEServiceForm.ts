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

  const setSuggestedFee = (next: DigitalTransactionType, value: number) => {
    if (feeTouched) return;
    const suggested = suggestServiceFee(next, value);
    setFeeStr(suggested > 0 ? String(suggested) : '');
  };

  const changeAmount = (value: string) => {
    setAmountStr(value);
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
    if (uri) setProofUri(uri);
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
    if (selectedWalletId === null) {
      setError(t('addWalletFirst'));
      return;
    }
    if (!draft) {
      setError(t('modalNeedAmount'));
      return;
    }
    if (showFee && !phone.trim()) {
      setError(t('modalNeedPhone'));
      return;
    }
    if (proofRequired && !proofUri) {
      setError(t('modalNeedProof'));
      return;
    }
    setError(null);
    try {
      await record.mutateAsync(draft);
      markSaved();
      router.back();
    } catch (e) {
      setError(errorMessage(e, t, 'modalSaveFailed'));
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
    setPhone,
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
    isPending: record.isPending,
    submit,
    goBack: router.back,
  };
}
