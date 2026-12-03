import type { SariState } from './sariStates';

// Rest-pose WebPs rendered from the vector states by scripts/mascot-stills/render.tsx; rerun it after editing any state.
export const SARI_STILLS: Record<SariState, number> = {
  default: require('@/assets/images/sari-stills/default.webp'),
  empty: require('@/assets/images/sari-stills/empty.webp'),
  error: require('@/assets/images/sari-stills/error.webp'),
  loading: require('@/assets/images/sari-stills/loading.webp'),
  'low-stock': require('@/assets/images/sari-stills/low-stock.webp'),
  'balance-cleared': require('@/assets/images/sari-stills/balance-cleared.webp'),
  'outstanding-balance': require('@/assets/images/sari-stills/outstanding-balance.webp'),
  inventory: require('@/assets/images/sari-stills/inventory.webp'),
  sales: require('@/assets/images/sari-stills/sales.webp'),
  utang: require('@/assets/images/sari-stills/utang.webp'),
  onboarding: require('@/assets/images/sari-stills/onboarding.webp'),
  delete: require('@/assets/images/sari-stills/delete.webp'),
  settings: require('@/assets/images/sari-stills/settings.webp'),
  reports: require('@/assets/images/sari-stills/reports.webp'),
  exit: require('@/assets/images/sari-stills/exit.webp'),
  unimplemented: require('@/assets/images/sari-stills/unimplemented.webp'),
  customers: require('@/assets/images/sari-stills/customers.webp'),
  'sale-recorded': require('@/assets/images/sari-stills/sale-recorded.webp'),
  'utang-recorded': require('@/assets/images/sari-stills/utang-recorded.webp'),
  guide: require('@/assets/images/sari-stills/guide.webp'),
};
