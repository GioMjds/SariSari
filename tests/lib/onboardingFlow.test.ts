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
import { seedProductId } from '@/lib/onboardingSandbox';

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

  it('advance walks every sub-step in order and crosses into the next screen', () => {
    let state = createFlowState(NAMES);
    const visited: string[] = [];
    for (;;) {
      visited.push(`${state.step}:${state.subStep}`);
      const next = advanceFrom(state);
      if (next === state) break;
      state = next;
    }
    const expected = STEPS.flatMap((step) =>
      SUB_STEPS[step].map((sub) => `${step}:${sub}`),
    );
    expect(visited).toEqual(expected);
  });

  it('ignores an advance from a stale position, so a double tap moves once', () => {
    const state = at('product', 'saved');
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
