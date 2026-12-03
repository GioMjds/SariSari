import {
  createFlowState,
  flowReducer,
  isFlowState,
  STEPS,
  SUB_STEPS,
  type FlowAction,
  type FlowPosition,
  type OnboardingFlowState,
  type StepId,
} from '@/lib/onboardingFlow';
import {
  practiceProducts,
  seedProductId,
  type SandboxOp,
} from '@/lib/onboardingSandbox';

jest.mock('@/database', () => {
  throw new Error('onboarding flow imported @/database');
});

const NAMES = { softdrinks: 'Softdrinks', bigas: 'Bigas' };

const at = (step: StepId, subStep: string): OnboardingFlowState =>
  ({ ...createFlowState(NAMES), step, subStep }) as OnboardingFlowState;

const advanceFrom = (state: OnboardingFlowState): OnboardingFlowState =>
  flowReducer(state, {
    type: 'advance',
    from: { step: state.step, subStep: state.subStep } as FlowPosition,
  });

const AT = '2026-12-01T09:00:00.000Z';
const SOFTDRINKS = seedProductId('softdrinks');
const BIGAS = seedProductId('bigas');

const ops = (state: OnboardingFlowState, ...list: SandboxOp[]) =>
  list.reduce((s, op) => flowReducer(s, { type: 'sandbox', op }), state);

const kapeId = (state: OnboardingFlowState) =>
  practiceProducts(state.sandbox)[0]!.id;

/** Runs the practice action of each named screen, in order. */
function practice(state: OnboardingFlowState, ...steps: StepId[]) {
  return steps.reduce((s, step) => {
    switch (step) {
      case 'product':
        return ops(s, { type: 'addProduct', name: 'Kape', price: 10, stock: 25 });
      case 'sale':
        return ops(
          s,
          { type: 'addToCart', productId: kapeId(s) },
          { type: 'addToCart', productId: kapeId(s) },
          { type: 'addToCart', productId: SOFTDRINKS },
          { type: 'recordSale', payment: 'cash', at: AT },
        );
      case 'utang': {
        const withRosa = ops(s, { type: 'addCustomer', name: 'Rosa', phone: '' });
        const rosa = withRosa.sandbox.customers[0]!.id;
        return ops(
          withRosa,
          { type: 'addToCart', productId: BIGAS },
          { type: 'addToCart', productId: SOFTDRINKS },
          { type: 'recordSale', payment: 'credit', customerId: rosa, at: AT },
        );
      }
      case 'payment': {
        const rosa = s.sandbox.customers[0]!.id;
        return ops(
          s,
          { type: 'recordPayment', customerId: rosa, amount: 20, at: AT },
          { type: 'recordPayment', customerId: rosa, amount: 65, at: AT },
        );
      }
      case 'restock':
        return ops(s, { type: 'restock', productId: kapeId(s), qty: 10, at: AT });
      default:
        return s;
    }
  }, state);
}

const doPractice = (state: OnboardingFlowState) => practice(state, state.step);

describe('onboardingFlow', () => {
  it('starts on the welcome greeting in Tagalog with nothing done', () => {
    const state = createFlowState(NAMES);
    expect(state).toMatchObject({
      step: 'welcome',
      subStep: 'greet',
      language: 'tl',
      storeName: '',
      ownerName: '',
      completed: false,
      skipped: false,
    });
  });

  it('advance walks every sub-step in order and crosses screens once each practice action is done', () => {
    let state = createFlowState(NAMES);
    const visited: string[] = [];
    const blockedAt: string[] = [];
    for (;;) {
      visited.push(`${state.step}:${state.subStep}`);
      let next = advanceFrom(state);
      if (next === state && state.step !== 'finish') {
        blockedAt.push(state.step);
        state = doPractice(state);
        next = advanceFrom(state);
      }
      if (next === state) break;
      state = next;
    }
    const expected = STEPS.flatMap((step) =>
      SUB_STEPS[step].map((sub) => `${step}:${sub}`),
    );
    expect(visited).toEqual(expected);
    expect(blockedAt).toEqual(['product', 'sale', 'utang', 'payment', 'restock']);
  });

  it('cannot leave a screen before its practice action is done', () => {
    const unsaved = at('product', 'saved');
    expect(advanceFrom(unsaved)).toBe(unsaved);

    const halfPaid = practice(at('payment', 'ledger'), 'product', 'utang');
    const rosa = halfPaid.sandbox.customers[0]!.id;
    const partly = flowReducer(halfPaid, {
      type: 'sandbox',
      op: { type: 'recordPayment', customerId: rosa, amount: 20, at: AT },
    });
    expect(advanceFrom(partly)).toBe(partly);
  });

  it('forward after back reopens a finished screen on its last sub-step', () => {
    const done = practice(at('sale', 'receipt'), 'product', 'sale');
    const back = flowReducer(done, { type: 'back' });
    expect(back).toMatchObject({ step: 'product', subStep: 'saved' });
    expect(advanceFrom(back)).toMatchObject({ step: 'sale', subStep: 'receipt' });
  });

  it('enters the finish screen at its first sub-step', () => {
    const state = practice(at('restock', 'lowStockHint'), 'product', 'restock');
    expect(advanceFrom(state)).toMatchObject({
      step: 'finish',
      subStep: 'celebrate',
    });
  });

  it('ignores an advance from a stale position, so a double tap moves once', () => {
    const state = practice(at('product', 'saved'), 'product');
    const once = advanceFrom(state);
    expect(once).toMatchObject({ step: 'sale', subStep: 'scenario' });
    const stale: FlowAction = {
      type: 'advance',
      from: { step: 'product', subStep: 'saved' },
    };
    expect(flowReducer(once, stale)).toBe(once);
  });

  it.each(STEPS.filter((s) => s !== 'welcome' && s !== 'finish'))(
    'skip from %s lands on the finish screen',
    (step) => {
      const state = at(step, SUB_STEPS[step][1]);
      expect(flowReducer(state, { type: 'skip' })).toMatchObject({
        step: 'finish',
        subStep: 'celebrate',
        skipped: true,
      });
    },
  );

  it('skip is not offered on welcome or finish', () => {
    for (const step of ['welcome', 'finish'] as const) {
      const state = at(step, SUB_STEPS[step][0]);
      expect(flowReducer(state, { type: 'skip' })).toBe(state);
    }
  });

  it("back lands on the previous screen's finished state", () => {
    expect(flowReducer(at('sale', 'total'), { type: 'back' })).toMatchObject({
      step: 'product',
      subStep: 'saved',
    });
    for (const step of ['welcome', 'finish'] as const) {
      const state = at(step, SUB_STEPS[step][0]);
      expect(flowReducer(state, { type: 'back' })).toBe(state);
    }
  });

  it('a sandbox op advances only when it is accepted', () => {
    const state = at('product', 'save');
    const from: FlowPosition = { step: 'product', subStep: 'save' };

    const rejected = flowReducer(state, {
      type: 'sandbox',
      op: { type: 'addProduct', name: '', price: 10, stock: 25 },
      advanceFrom: from,
    });
    expect(rejected).toBe(state);

    const saved = flowReducer(state, {
      type: 'sandbox',
      op: { type: 'addProduct', name: 'Kape', price: 10, stock: 25 },
      advanceFrom: from,
    });
    expect(saved.subStep).toBe('saved');
    expect(saved.sandbox.products.some((p) => p.name === 'Kape')).toBe(true);
  });

  it('a sandbox op without advanceFrom keeps the position', () => {
    const state = at('sale', 'tapProduct');
    const next = flowReducer(state, {
      type: 'sandbox',
      op: { type: 'addToCart', productId: seedProductId('softdrinks') },
    });
    expect(next.subStep).toBe('tapProduct');
    expect(next.sandbox.cart).toHaveLength(1);
  });

  it('complete needs the finish screen and an owner name, then freezes the state', () => {
    expect(flowReducer(at('restock', 'done'), { type: 'complete' })).toMatchObject(
      { completed: false },
    );

    const unnamed = at('finish', 'choice');
    expect(flowReducer(unnamed, { type: 'complete' })).toBe(unnamed);

    const named = flowReducer(unnamed, { type: 'setOwnerName', name: 'Nena' });
    const done = flowReducer(named, { type: 'complete' });
    expect(done.completed).toBe(true);
    expect(flowReducer(done, { type: 'setOwnerName', name: 'X' })).toBe(done);
  });

  it('stores the keep-products choice, which starts as start clean', () => {
    const state = at('finish', 'choice');
    expect(state.keepProducts).toBe(false);
    expect(flowReducer(state, { type: 'setKeepProducts', keep: true }).keepProducts).toBe(true);
  });

  it('asks the choice only when the owner added a product', () => {
    const skipped = flowReducer(at('product', 'intro'), { type: 'skip' });
    const named = flowReducer(skipped, { type: 'setOwnerName', name: 'Nena' });
    expect(skipped.skipped).toBe(true);
    expect(advanceFrom(advanceFrom(advanceFrom(named))).subStep).toBe('ready');

    let withProduct = flowReducer(at('finish', 'ownerName'), {
      type: 'sandbox',
      op: { type: 'addProduct', name: 'Kape', price: 10, stock: 25 },
    });
    withProduct = flowReducer(withProduct, { type: 'setOwnerName', name: 'Nena' });
    expect(advanceFrom(withProduct).subStep).toBe('choice');
  });

  it('stores the store name and Screen 1 language choice', () => {
    let state = createFlowState(NAMES);
    state = flowReducer(state, { type: 'setStoreName', name: 'Tindahan ni Nena' });
    state = flowReducer(state, { type: 'setLanguage', language: 'en' });
    expect(state).toMatchObject({ storeName: 'Tindahan ni Nena', language: 'en' });
  });

  it('isFlowState accepts a real state and rejects damaged ones', () => {
    const state = createFlowState(NAMES);
    expect(isFlowState(state)).toBe(true);
    expect(isFlowState(null)).toBe(false);
    expect(isFlowState({ ...state, step: 'gone' })).toBe(false);
    expect(isFlowState({ ...state, subStep: 'greet', step: 'sale' })).toBe(false);
    expect(isFlowState({ ...state, sandbox: { nextId: 1 } })).toBe(false);
  });
});
