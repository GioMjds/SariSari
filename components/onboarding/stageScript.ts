import type { TFunction } from 'i18next';
import type { SariState } from '@/components/mascot';
import {
  PRACTICE_FIRST_PAYMENT,
  PRACTICE_RESTOCK_QTY,
  PRACTICE_SEED_PRODUCTS,
  PRACTICE_UTANG_ORDER,
} from '@/constants';
import { formatPesos } from '@/lib/money';
import type { OnboardingFlowState } from '@/lib/onboardingFlow';
import { practiceProducts, seedProductId } from '@/lib/onboardingSandbox';
import { issueParams, practiceCustomer, type Issue } from './practiceStep';

/** Sub-steps that show Sari large: story, intro and celebration moments. */
const HERO_SUB_STEPS = new Set([
  'welcome.greet',
  'welcome.intro',
  'welcome.confirmName',
  'welcome.ready',
  'product.intro',
  'sale.scenario',
  'utang.intro',
  'payment.scenario',
  'payment.cleared',
  'restock.story',
  'finish.celebrate',
  'finish.summary',
  'finish.ready',
  'finish.bye',
]);

export const isHeroSubStep = ({ step, subStep }: OnboardingFlowState) =>
  HERO_SUB_STEPS.has(`${step}.${subStep}`);

/** Spotlight target ids; the work area passes them to useOnboardingTarget. */
export const TARGET = {
  storeName: 'storeName',
  samples: 'samples',
  nameField: 'nameField',
  priceField: 'priceField',
  stockField: 'stockField',
  tileOwner: 'tileOwner',
  tileSoftdrinks: 'tileSoftdrinks',
  total: 'total',
  receipt: 'receipt',
  customerField: 'customerField',
  phoneField: 'phoneField',
  cartRows: 'cartRows',
  creditChoice: 'creditChoice',
  utangSummary: 'utangSummary',
  balance: 'balance',
  ledger: 'ledger',
  notifPrime: 'notifPrime',
  payButton: 'payButton',
  amountField: 'amountField',
  productCard: 'productCard',
  restockButton: 'restockButton',
  qtyField: 'qtyField',
} as const;

// Save, Bayad na and the confirm buttons live in the action bar, which is never dimmed, so they need no target.
const SUB_STEP_TARGETS: Readonly<Record<string, string>> = {
  'welcome.askName': TARGET.storeName,
  'product.samples': TARGET.samples,
  'product.name': TARGET.nameField,
  'product.price': TARGET.priceField,
  'product.stock': TARGET.stockField,
  'sale.tapProduct': TARGET.tileOwner,
  'sale.tapSoftdrinks': TARGET.tileSoftdrinks,
  'sale.total': TARGET.total,
  'sale.confirm': TARGET.total,
  'sale.receipt': TARGET.receipt,
  'utang.customerName': TARGET.customerField,
  'utang.customerPhone': TARGET.phoneField,
  'utang.cart': TARGET.cartRows,
  'utang.credit': TARGET.creditChoice,
  'utang.confirm': TARGET.utangSummary,
  'utang.balance': TARGET.balance,
  'utang.entry': TARGET.ledger,
  'utang.notifPrime': TARGET.notifPrime,
  'payment.payButton': TARGET.payButton,
  'payment.amount': TARGET.amountField,
  'payment.partialDone': TARGET.balance,
  'payment.nextDay': TARGET.amountField,
  'payment.cleared': TARGET.balance,
  'payment.ledger': TARGET.ledger,
  'restock.productCard': TARGET.productCard,
  'restock.restockButton': TARGET.restockButton,
  'restock.quantity': TARGET.qtyField,
  'restock.done': TARGET.productCard,
};

/** The target the spotlight lights on this sub-step, or null for none. */
export const targetFor = ({
  step,
  subStep,
}: OnboardingFlowState): string | null =>
  SUB_STEP_TARGETS[`${step}.${subStep}`] ?? null;

/** Sub-steps where Sari points at the next thing to do, in the guide pose. */
const GUIDE_SUB_STEPS = new Set([
  'product.samples',
  'product.name',
  'product.price',
  'product.stock',
  'product.save',
  'sale.tapProduct',
  'sale.tapSoftdrinks',
  'sale.total',
  'sale.confirm',
  'utang.customerName',
  'utang.customerPhone',
  'utang.cart',
  'utang.credit',
  'utang.confirm',
  'payment.payButton',
  'payment.amount',
  'payment.nextDay',
  'restock.productCard',
  'restock.restockButton',
  'restock.quantity',
]);

/** A short reaction that overrides Sari's pose and line: a refused field, or a tap on Sari. */
export type Moment = { kind: 'issue'; issue: Issue } | { kind: 'wave' };

/** Sari's pose for the current sub-step; a moment replaces it for a beat. */
export function sariStateFor(
  state: OnboardingFlowState,
  moment: Moment | null = null,
): SariState {
  if (moment?.kind === 'issue') return 'error';
  if (moment?.kind === 'wave') return 'default';
  if (GUIDE_SUB_STEPS.has(`${state.step}.${state.subStep}`)) return 'guide';
  switch (state.step) {
    case 'welcome':
      return state.storeName.trim() ? 'onboarding' : 'default';
    case 'product':
    case 'restock':
      return 'inventory';
    case 'sale':
      return 'sales';
    case 'utang':
      return state.subStep === 'intro' ? 'utang' : 'outstanding-balance';
    case 'payment':
      return state.subStep === 'cleared' || state.subStep === 'ledger'
        ? 'balance-cleared'
        : 'outstanding-balance';
    case 'finish':
      if (state.subStep === 'bye') return 'default';
      // Clearing practice data shows the delete pose; with nothing to clear she stays happy.
      return state.subStep === 'ready' &&
        !state.keepProducts &&
        practiceProducts(state.sandbox).length > 0
        ? 'delete'
        : 'onboarding';
  }
}

// Longer store names are cut in the bubble so a line stays within two lines.
const BUBBLE_NAME_MAX = 24;

const UTANG_TOTAL = PRACTICE_SEED_PRODUCTS.reduce(
  (sum, seed) => sum + seed.price * PRACTICE_UTANG_ORDER[seed.key],
  0,
);

/** The bubble line for the current sub-step, with names and amounts filled in. */
export function lineFor(
  t: TFunction,
  state: OnboardingFlowState,
  moment: Moment | null = null,
): string {
  if (moment?.kind === 'wave') return t('lines.welcome.wave');
  if (moment?.kind === 'issue')
    return t(`lines.issues.${moment.issue}`, issueParams(state));
  const { step, subStep, sandbox, skipped } = state;
  const storeName = state.storeName.trim();
  const nameOf = (id: number) =>
    sandbox.products.find((p) => p.id === id)?.name ?? '';
  const softdrinks = nameOf(seedProductId('softdrinks'));
  const product = practiceProducts(sandbox)[0];

  let key = `lines.${step}.${subStep}`;
  if (key === 'lines.welcome.confirmName' && !storeName) key += 'Blank';
  if (key === 'lines.finish.celebrate' && skipped)
    key = 'lines.finish.celebrateSkipped';

  return t(key, {
    storeName:
      storeName.length > BUBBLE_NAME_MAX
        ? `${storeName.slice(0, BUBBLE_NAME_MAX - 1).trimEnd()}…`
        : storeName,
    softdrinks,
    bigas: nameOf(seedProductId('bigas')),
    product: product?.name ?? softdrinks,
    customer: practiceCustomer(sandbox)?.name ?? t('customerDefault'),
    total: formatPesos(UTANG_TOTAL),
    first: formatPesos(PRACTICE_FIRST_PAYMENT),
    rest: formatPesos(UTANG_TOTAL - PRACTICE_FIRST_PAYMENT),
    qty: PRACTICE_RESTOCK_QTY,
    // The restock has already raised the stock by the time Sari reports it.
    stock: product?.stock ?? 0,
    button: t('logTitle_restock', { ns: 'inventory' }),
  });
}
