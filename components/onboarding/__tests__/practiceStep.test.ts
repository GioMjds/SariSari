import { MIN_PRACTICE_STOCK } from '@/constants';
import {
  createFlowState,
  flowReducer,
  type FlowAction,
  type OnboardingFlowState,
  type StepId,
} from '@/lib/onboardingFlow';
import { cartQty, cartTotal, seedProductId } from '@/lib/onboardingSandbox';
import { toCartLine, toProduct } from '../practiceAdapters';
import {
  draftIssue,
  EMPTY_DRAFT,
  ownerProduct,
  primaryAction,
  tileAction,
  type Draft,
} from '../practiceStep';

const NOW = '2026-12-03T00:00:00.000Z';
const fresh = () => createFlowState({ softdrinks: 'Softdrinks', bigas: 'Bigas (1 kilo)' });
const run = (state: OnboardingFlowState, actions: FlowAction[]) =>
  actions.reduce(flowReducer, state);
const at = (state: OnboardingFlowState) => `${state.step}.${state.subStep}`;

/** Presses the primary button once, as the hook does. */
function press(state: OnboardingFlowState, draft: Draft = EMPTY_DRAFT) {
  const action = primaryAction(state, draft, NOW);
  return action.type === 'dispatch' ? run(state, action.actions) : state;
}

/** Presses until the flow reaches `target`, with `draft` typed in. */
function pressTo(state: OnboardingFlowState, target: string, draft: Draft = EMPTY_DRAFT) {
  let next = state;
  for (let i = 0; i < 30 && at(next) !== target; i++) next = press(next, draft);
  expect(at(next)).toBe(target);
  return next;
}

const KAPE: Draft = { name: 'Kape', price: '10', stock: '25' };
const atSale = () => pressTo(pressTo(fresh(), 'product.save', KAPE), 'sale.scenario', KAPE);

describe('draftIssue', () => {
  const { sandbox } = fresh();

  it('asks name, then price, then stock', () => {
    expect(draftIssue(EMPTY_DRAFT, sandbox, 'stock')).toBe('name');
    expect(draftIssue({ ...KAPE, price: '0' }, sandbox, 'stock')).toBe('price');
    expect(draftIssue({ ...KAPE, stock: '1' }, sandbox, 'stock')).toBe('stock');
    expect(draftIssue(KAPE, sandbox, 'stock')).toBeNull();
  });

  it('ignores fields that are not asked yet', () => {
    expect(draftIssue({ name: 'Kape', price: '', stock: '' }, sandbox, 'name')).toBeNull();
    expect(draftIssue({ name: 'Kape', price: '10', stock: '' }, sandbox, 'price')).toBeNull();
  });

  it('refuses a price that is blank, zero or not digits', () => {
    for (const price of ['', '0', 'abc', '1.5']) {
      expect(draftIssue({ ...KAPE, price }, sandbox, 'price')).toBe('price');
    }
  });

  it('refuses a name that matches a store item, ignoring case', () => {
    expect(draftIssue({ ...KAPE, name: ' softdrinks ' }, sandbox, 'name')).toBe('nameTaken');
  });

  it('keeps the stock floor the sale needs', () => {
    expect(draftIssue({ ...KAPE, stock: String(MIN_PRACTICE_STOCK) }, sandbox, 'stock')).toBeNull();
  });
});

describe('primaryAction on Screen 2', () => {
  it('raises an issue instead of moving on', () => {
    const state = pressTo(fresh(), 'product.name');
    expect(primaryAction(state, EMPTY_DRAFT, NOW)).toEqual({ type: 'issue', issue: 'name' });
  });

  it('walks the fields in order and saves only on the save sub-step', () => {
    const state = pressTo(fresh(), 'product.save', KAPE);
    expect(state.sandbox.products).toHaveLength(2);
    const saved = press(state, KAPE);
    expect(at(saved)).toBe('product.saved');
    expect(ownerProduct(saved.sandbox)).toMatchObject({ name: 'Kape', price: 10, stock: 25 });
  });

  it('asks the earlier fields again when a resumed run lost the draft', () => {
    const state = pressTo(fresh(), 'product.save', KAPE);
    expect(primaryAction(state, EMPTY_DRAFT, NOW)).toEqual({ type: 'issue', issue: 'name' });
  });
});

describe('Screen 3 taps and primary', () => {
  it('only the lit tile reacts, and only up to what Mang Ben takes', () => {
    let state = atSale();
    state = press(state);
    expect(at(state)).toBe('sale.tapProduct');
    const kape = ownerProduct(state.sandbox)!.id;
    const soft = seedProductId('softdrinks');

    expect(tileAction(state, soft, 1)).toBeNull();
    const first = tileAction(state, kape, 1)!;
    state = flowReducer(state, first);
    expect(at(state)).toBe('sale.tapProduct');
    state = flowReducer(state, tileAction(state, kape, 1)!);
    expect(at(state)).toBe('sale.tapSoftdrinks');
    expect(cartQty(state.sandbox.cart, kape)).toBe(2);
  });

  it('lets the owner take one back before the second tap', () => {
    let state = press(atSale());
    const kape = ownerProduct(state.sandbox)!.id;
    state = flowReducer(state, tileAction(state, kape, 1)!);
    state = flowReducer(state, tileAction(state, kape, -1)!);
    expect(cartQty(state.sandbox.cart, kape)).toBe(0);
    expect(tileAction(state, kape, -1)).toBeNull();
  });

  it('primary fills the cart for a step done without taps', () => {
    const state = pressTo(atSale(), 'sale.total');
    expect(cartTotal(state.sandbox)).toBe(2 * 10 + 20);
  });

  it('confirm records the sale, clears the cart and reduces stock', () => {
    const confirmed = pressTo(atSale(), 'sale.confirm');
    const done = press(confirmed);
    expect(at(done)).toBe('sale.done');
    expect(done.sandbox.sales).toHaveLength(1);
    expect(done.sandbox.cart).toHaveLength(0);
    expect(ownerProduct(done.sandbox)!.stock).toBe(23);
    expect(done.sandbox.products.find((p) => p.id === seedProductId('softdrinks'))!.stock).toBe(23);
  });

  it('can leave Screen 3 once the sale is recorded', () => {
    const state = pressTo(atSale(), 'utang.intro');
    expect(state.step satisfies StepId).toBe('utang');
  });
});

describe('practice adapters', () => {
  it('maps a sandbox product to the production POS shapes', () => {
    const product = ownerProduct(pressTo(fresh(), 'product.saved', KAPE).sandbox)!;
    expect(toProduct(product)).toMatchObject({ id: product.id, name: 'Kape', price: 10, quantity: 25, is_favorite: false });
    expect(toCartLine(product, 2)).toMatchObject({ product_id: product.id, quantity: 2, selected_unit: 'retail' });
  });
});
