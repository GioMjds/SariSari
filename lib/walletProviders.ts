import type { ImageSourcePropType } from 'react-native';
import type { DigitalWalletType } from '@/types/digitalServices.types';
import { E_LOAD_NETWORKS, isEloadNetwork } from './eload-networks';
import { PAYMENT_CHANNELS } from './payment-channels';

const ALL_PROVIDERS = [...PAYMENT_CHANNELS, ...E_LOAD_NETWORKS];

/** Wide wordmark logos that need a wider tile to stay legible. */
const WIDE_LOGOS = new Set([
  'gcash',
  'shopeepay',
  'securitybank',
  'pnb',
  'chinabank',
  'globe',
  'dito',
]);

export const providerLogo = (
  id: string | null | undefined,
): ImageSourcePropType | undefined =>
  id ? ALL_PROVIDERS.find((p) => p.id === id)?.logo : undefined;

export const providerLabel = (id: string | null | undefined): string | null =>
  (id && ALL_PROVIDERS.find((p) => p.id === id)?.label) || null;

export const isWideLogo = (id: string | null | undefined): boolean =>
  !!id && WIDE_LOGOS.has(id);

/** Keeps the stored wallet_type within its existing CHECK values. */
export function walletTypeForProvider(
  id: string | null | undefined,
): DigitalWalletType {
  if (id === 'gcash' || id === 'maya') return id;
  if (isEloadNetwork(id)) return 'telco_load';
  if (id && PAYMENT_CHANNELS.some((c) => c.id === id)) return 'bank';
  return 'other';
}
