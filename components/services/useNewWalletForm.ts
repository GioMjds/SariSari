import { useCreateWallet, useWallets } from '@/hooks/useDigitalServices';
import { E_LOAD_NETWORKS } from '@/lib/eload-networks';
import { tryParsePesosInput } from '@/lib/money';
import { PAYMENT_CHANNELS } from '@/lib/payment-channels';
import { walletTypeForProvider } from '@/lib/walletProviders';
import type { NewDigitalWallet } from '@/types/digitalServices.types';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { errorMessage } from './eServicesFormat';
import type { ProviderOption } from './ProviderGrid';
import { useDiscardGuard } from './useDiscardGuard';

/** Tile id for a provider that has no logo; the owner types the name. */
export const WALLET_OTHER = 'other';

const toOption = (p: { id: string; label: string }): ProviderOption => ({
  id: p.id,
  label: p.label,
  logoId: p.id,
});

export const BANK_OPTIONS = PAYMENT_CHANNELS.map(toOption);
export const LOAD_OPTIONS = E_LOAD_NETWORKS.map(toOption);

export type WalletField = 'provider' | 'name';

export function useNewWalletForm() {
  const { t } = useTranslation('eServices');
  const router = useRouter();
  const createWallet = useCreateWallet();
  const wallets = useWallets().data ?? [];

  const [providerId, setProviderId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [nameTouched, setNameTouched] = useState(false);
  const [balanceStr, setBalanceStr] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [errorField, setErrorField] = useState<WalletField | null>(null);
  const [errorTick, setErrorTick] = useState(0);
  const markSaved = useDiscardGuard(providerId !== null || balanceStr !== '');
  const nameTaken = wallets.some(
    (w) => w.name.trim().toLowerCase() === name.trim().toLowerCase(),
  );

  const fail = (field: WalletField | null, message: string) => {
    setError(message);
    setErrorField(field);
    setErrorTick((n) => n + 1);
  };

  const selectProvider = (option: ProviderOption) => {
    setProviderId(option.id);
    setError(null);
    setErrorField(null);
    if (!nameTouched) {
      setName(option.id === WALLET_OTHER ? '' : option.label);
    }
  };

  const changeName = (value: string) => {
    setNameTouched(true);
    setName(value);
    if (errorField === 'name') {
      setError(null);
      setErrorField(null);
    }
  };

  const submit = async () => {
    if (!providerId) return fail('provider', t('walletNeedProvider'));
    if (!name.trim()) return fail('name', t('walletNeedName'));
    const isOther = providerId === WALLET_OTHER;
    const wallet: NewDigitalWallet = {
      name,
      walletType: walletTypeForProvider(isOther ? null : providerId),
      provider: isOther ? null : providerId,
      openingBalance: Math.round(
        tryParsePesosInput(balanceStr),
      ) as NewDigitalWallet['openingBalance'],
    };
    try {
      await createWallet.mutateAsync(wallet);
      markSaved();
      router.back();
    } catch (e) {
      fail(null, errorMessage(e, t, 'modalSaveFailed'));
    }
  };

  return {
    providerId,
    name,
    nameTaken: !!name.trim() && nameTaken,
    balanceStr,
    setBalanceStr,
    error,
    errorField,
    errorTick,
    isPending: createWallet.isPending,
    selectProvider,
    changeName,
    submit,
    goBack: router.back,
  };
}
