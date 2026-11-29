import { type Href, router } from 'expo-router';

// May add more destinations in the future for feature expansions
export const MORE_ROUTES = {
  home: '/(tabs)/more',
  cash: '/settings/cash-entries',
  reports: '/settings/reports',
  corrections: '/reports/corrections',
  palengke: '/settings/palengke-sheet',
  reprice: '/settings/reprice',
  eServices: '/settings/e-services-ledger',
  backup: '/settings/backup',
  permits: '/settings/permits',
  salesExport: '/settings/sales-export',
  settings: '/settings/settings',
} as const satisfies Record<string, Href>;

export type MoreDestination =
  | typeof MORE_ROUTES.cash
  | typeof MORE_ROUTES.reports
  | typeof MORE_ROUTES.corrections
  | typeof MORE_ROUTES.palengke
  | typeof MORE_ROUTES.reprice
  | typeof MORE_ROUTES.eServices
  | typeof MORE_ROUTES.backup
  | typeof MORE_ROUTES.permits
  | typeof MORE_ROUTES.salesExport
  | typeof MORE_ROUTES.settings;

export function goBackToMore(): void {
  if (router.canGoBack()) {
    router.back();
    return;
  }
  router.replace(MORE_ROUTES.home);
}
