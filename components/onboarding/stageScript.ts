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
  'restock.story',
  'finish.celebrate',
  'finish.summary',
  'finish.ready',
  'finish.bye',
]);

export const isHeroSubStep = ({ step, subStep }: OnboardingFlowState) =>
  HERO_SUB_STEPS.has(`${step}.${subStep}`);

/** Spotlight target ids; the work area passes them to useOnboardingTarget. */
export const TARGET = { storeName: 'storeName' } as const;

const SUB_STEP_TARGETS: Record<string, string> = {
  'welcome.askName': TARGET.storeName,
};

/** The target the spotlight lights on this sub-step, or null for none. */
export const targetFor = ({ step, subStep }: OnboardingFlowState): string | null =>
  SUB_STEP_TARGETS[`${step}.${subStep}`] ?? null;

/** Sari's pose for the current sub-step. */
export function sariStateFor(state: OnboardingFlowState): SariState {
  switch (state.step) {
    case 'welcome':
      return state.storeName.trim() ? 'onboarding' : 'default';
    case 'product':
    case 'restock':
      return 'inventory';
    case 'sale':
      return 'sales';
    case 'utang':
      return state.subStep === 'balance' || state.subStep === 'entry'
        ? 'outstanding-balance'
        : 'utang';
    case 'payment':
      return state.subStep === 'cleared' || state.subStep === 'ledger'
        ? 'balance-cleared'
        : 'outstanding-balance';
    case 'finish':
      return 'onboarding';
  }
}

// Longer store names are cut in the bubble so a line stays within two lines.
const BUBBLE_NAME_MAX = 24;

const UTANG_TOTAL = PRACTICE_SEED_PRODUCTS.reduce(
  (sum, seed) => sum + seed.price * PRACTICE_UTANG_ORDER[seed.key],
  0,
);

/** The bubble line for the current sub-step, with names and amounts filled in. */
export function lineFor(t: TFunction, state: OnboardingFlowState): string {
  const { step, subStep, sandbox, skipped } = state;
  const storeName = state.storeName.trim();
  const nameOf = (id: number) =>
    sandbox.products.find((p) => p.id === id)?.name ?? '';
  const softdrinks = nameOf(seedProductId('softdrinks'));
  const product = practiceProducts(sandbox)[0];

  let key = `lines.${step}.${subStep}`;
  if (key === 'lines.welcome.confirmName' && !storeName) key += 'Blank';
  if (key === 'lines.finish.celebrate' && skipped) key = 'lines.finish.celebrateSkipped';

  return t(key, {
    storeName:
      storeName.length > BUBBLE_NAME_MAX
        ? `${storeName.slice(0, BUBBLE_NAME_MAX - 1).trimEnd()}…`
        : storeName,
    softdrinks,
    bigas: nameOf(seedProductId('bigas')),
    product: product?.name ?? softdrinks,
    total: formatPesos(UTANG_TOTAL),
    first: formatPesos(PRACTICE_FIRST_PAYMENT),
    rest: formatPesos(UTANG_TOTAL - PRACTICE_FIRST_PAYMENT),
    qty: PRACTICE_RESTOCK_QTY,
    stock: (product?.stock ?? 0) + PRACTICE_RESTOCK_QTY,
  });
}
