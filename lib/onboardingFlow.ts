import {
  applySandboxOp,
  balanceOf,
  createSandbox,
  isSandbox,
  practiceProducts,
  practiceProgress,
  type Sandbox,
  type SandboxOp,
} from '@/lib/onboardingSandbox';

/**
 * onboardingFlow - finite state machine for the first-run onboarding.
 * Screens render from this state only. Every transition is a pure
 * reducer case; rejected actions return the same state object.
 */

export const STEPS = [
  'welcome',
  'product',
  'sale',
  'utang',
  'payment',
  'restock',
  'finish',
] as const;

export type StepId = (typeof STEPS)[number];

/** Spotlight targets and Sari lines per screen, in the order they play. */
export const SUB_STEPS = {
  welcome: ['greet', 'intro', 'askName', 'confirmName', 'ready'],
  product: ['intro', 'samples', 'name', 'price', 'stock', 'save', 'saved'],
  sale: [
    'scenario',
    'tapProduct',
    'tapSoftdrinks',
    'total',
    'confirm',
    'done',
    'receipt',
  ],
  utang: [
    'intro',
    'customerName',
    'customerPhone',
    'cart',
    'credit',
    'confirm',
    'balance',
    'entry',
    'notifPrime',
  ],
  payment: [
    'scenario',
    'payButton',
    'amount',
    'partialDone',
    'nextDay',
    'cleared',
    'ledger',
  ],
  restock: [
    'story',
    'bought',
    'productCard',
    'restockButton',
    'quantity',
    'done',
    'lowStockHint',
  ],
  finish: ['celebrate', 'summary', 'ownerName', 'choice', 'ready', 'bye'],
} as const satisfies Record<StepId, readonly string[]>;

export type SubStepOf<S extends StepId> = (typeof SUB_STEPS)[S][number];

export type FlowPosition = {
  [S in StepId]: { step: S; subStep: SubStepOf<S> };
}[StepId];

export type OnboardingLanguage = 'tl' | 'en';

export type OnboardingFlowState = FlowPosition & {
  sandbox: Sandbox;
  /** Screen 1 toggle; only the store name placeholder and Start button follow it. */
  language: OnboardingLanguage;
  storeName: string;
  ownerName: string;
  /** Finish choice: keep the owner's practice products (default) or start clean. */
  keepProducts: boolean;
  completed: boolean;
  skipped: boolean;
};

export type FlowAction =
  /** `from` guards against double taps advancing twice. */
  | { type: 'advance'; from: FlowPosition }
  | { type: 'back' }
  | { type: 'skip' }
  | { type: 'setStoreName'; name: string }
  | { type: 'setOwnerName'; name: string }
  | { type: 'setKeepProducts'; keep: boolean }
  | { type: 'setLanguage'; language: OnboardingLanguage }
  /** Applies the op; advances too when the op is accepted and the state is at `advanceFrom`. */
  | { type: 'sandbox'; op: SandboxOp; advanceFrom?: FlowPosition }
  | { type: 'complete' };

export function createFlowState(
  seedNames: Parameters<typeof createSandbox>[0],
): OnboardingFlowState {
  return {
    step: 'welcome',
    subStep: 'greet',
    sandbox: createSandbox(seedNames),
    language: 'tl',
    storeName: '',
    ownerName: '',
    keepProducts: false,
    completed: false,
    skipped: false,
  };
}

export const stepIndex = (step: StepId): number => STEPS.indexOf(step);

const subStepsOf = (step: StepId): readonly string[] => SUB_STEPS[step];

const isAt = (state: OnboardingFlowState, position: FlowPosition): boolean =>
  state.step === position.step && state.subStep === position.subStep;

function moveTo(
  state: OnboardingFlowState,
  step: StepId,
  index: number,
): OnboardingFlowState {
  return { ...state, step, subStep: subStepsOf(step)[index] } as OnboardingFlowState;
}

/** Whether a screen's practice action is done; advance cannot leave the screen before it. */
export function stepDone(step: StepId, sandbox: Sandbox): boolean {
  const progress = practiceProgress(sandbox);
  switch (step) {
    case 'welcome':
    case 'finish':
      return true;
    case 'product':
      return progress.product;
    case 'sale':
      return progress.sale;
    case 'utang':
      return progress.utang;
    case 'payment':
      return (
        progress.payment &&
        sandbox.customers.every((c) => balanceOf(sandbox, c.id) === 0)
      );
    case 'restock':
      return sandbox.restocks.length > 0;
  }
}

function advance(state: OnboardingFlowState): OnboardingFlowState {
  const subs = subStepsOf(state.step);
  const subIndex = subs.indexOf(state.subStep);
  if (subIndex < subs.length - 1) {
    // Nothing to keep when no product was added (a skipped run), so the choice is not asked.
    const skipChoice =
      state.step === 'finish' &&
      subs[subIndex + 1] === 'choice' &&
      practiceProducts(state.sandbox).length === 0;
    return moveTo(state, state.step, subIndex + (skipChoice ? 2 : 1));
  }
  const next = STEPS[stepIndex(state.step) + 1];
  if (!next || !stepDone(state.step, state.sandbox)) return state;
  // A screen already done (forward again after back) opens on its finished sub-step.
  const reentry = next !== 'finish' && stepDone(next, state.sandbox);
  const entry = reentry ? subStepsOf(next).length - 1 : 0;
  return moveTo(state, next, entry);
}

export function flowReducer(
  state: OnboardingFlowState,
  action: FlowAction,
): OnboardingFlowState {
  if (state.completed) return state;
  switch (action.type) {
    case 'advance':
      return isAt(state, action.from) ? advance(state) : state;
    case 'back': {
      // Back lands on the previous screen's finished state, so its practice
      // action is never repeated. Finish has no back: the run is over.
      const previous = STEPS[stepIndex(state.step) - 1];
      if (!previous || state.step === 'finish') return state;
      return moveTo(state, previous, subStepsOf(previous).length - 1);
    }
    case 'skip':
      if (state.step === 'welcome' || state.step === 'finish') return state;
      return { ...moveTo(state, 'finish', 0), skipped: true };
    case 'setStoreName':
      return { ...state, storeName: action.name };
    case 'setOwnerName':
      return { ...state, ownerName: action.name };
    case 'setKeepProducts':
      return { ...state, keepProducts: action.keep };
    case 'setLanguage':
      return { ...state, language: action.language };
    case 'sandbox': {
      const sandbox = applySandboxOp(state.sandbox, action.op);
      if (sandbox === state.sandbox) return state;
      const next = { ...state, sandbox };
      return action.advanceFrom && isAt(state, action.advanceFrom)
        ? advance(next)
        : next;
    }
    case 'complete':
      // Owner auth needs a name, so the run cannot finish without one.
      if (state.step !== 'finish' || state.ownerName.trim().length === 0)
        return state;
      return { ...state, completed: true };
  }
}

/** Shape check for progress restored from storage. */
export function isFlowState(value: unknown): value is OnboardingFlowState {
  if (typeof value !== 'object' || value === null) return false;
  const v = value as Record<keyof OnboardingFlowState, unknown>;
  return (
    STEPS.includes(v.step as StepId) &&
    subStepsOf(v.step as StepId).includes(v.subStep as string) &&
    (v.language === 'tl' || v.language === 'en') &&
    typeof v.storeName === 'string' &&
    typeof v.ownerName === 'string' &&
    typeof v.keepProducts === 'boolean' &&
    typeof v.completed === 'boolean' &&
    typeof v.skipped === 'boolean' &&
    isSandbox(v.sandbox)
  );
}
