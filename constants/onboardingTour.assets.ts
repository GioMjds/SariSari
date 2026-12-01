import { ImageSourcePropType } from 'react-native';

export type SariState =
  | 'default'
  | 'sales'
  | 'inventory'
  | 'lowStock'
  | 'utang'
  | 'balanceCleared'
  | 'reports';

export const SARI_STATE_ASSETS: Record<SariState, ImageSourcePropType> = {
  default: require('@/assets/images/sari-emotions/sari-default-state.webp'),
  sales: require('@/assets/images/sari-emotions/sari-sales-state.webp'),
  inventory: require('@/assets/images/sari-emotions/sari-inventory-state.webp'),
  lowStock: require('@/assets/images/sari-emotions/sari-low-stock-state.webp'),
  utang: require('@/assets/images/sari-emotions/sari-utang-state.webp'),
  balanceCleared: require('@/assets/images/sari-emotions/sari-balance-cleared-state.webp'),
  reports: require('@/assets/images/sari-emotions/sari-reports-state.webp'),
};

export const SARI_FALLBACK_ASSET = SARI_STATE_ASSETS.default;

// The three files below start as copies of sari-default-state.webp.
// Overwrite them with the real art (see docs/superpowers/sari-art-prompts.md).
export const SARI_WELCOME_ASSET: ImageSourcePropType = require('@/assets/images/sari-emotions/sari-welcome-state.webp');
export const SARI_CELEBRATE_ASSET: ImageSourcePropType = require('@/assets/images/sari-emotions/sari-celebrate-state.webp');
export const SARI_POINTING_ASSET: ImageSourcePropType = require('@/assets/images/sari-emotions/sari-pointing-state.webp');

// Still imported by app/index.tsx.
export const SARI_READY_ASSET: ImageSourcePropType = SARI_STATE_ASSETS.default;
