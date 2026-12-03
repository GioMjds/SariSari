import { MIN_PRACTICE_STOCK } from '@/constants';
import {
  createFlowState,
  flowReducer,
  type FlowAction,
  type OnboardingFlowState,
  type StepId,
} from '@/lib/onboardingFlow';
import { balanceOf, cartQty, cartTotal, productsToKeep, seedProductId } from '@/lib/onboardingSandbox';
import { TARGET, targetFor } from '../stageScript';
import { toCartLine, toProduct } from '../practiceAdapters';
import {
  draftIssue,
  EMPTY_DRAFT,
  ownerProduct,
  expectedPayment,
  paymentText,
  practiceCustomer,
  primaryAction,
  restockQtyText,
  tapTargets,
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

const KAPE: Draft = { ...EMPTY_DRAFT, name: 'Kape', price: '10', stock: '25' };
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
    expect(draftIssue({ ...EMPTY_DRAFT, name: 'Kape' }, sandbox, 'name')).toBeNull();
    expect(draftIssue({ ...EMPTY_DRAFT, name: 'Kape', price: '10' }, sandbox, 'price')).toBeNull();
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

const ROSA: Draft = { ...KAPE, customer: 'Aling Rosa', phone: '' };
const atUtang = () => pressTo(atSale(), 'utang.customerName', ROSA);
const withRosa = (): OnboardingFlowState => pressTo(atUtang(), 'utang.cart', ROSA);
const typed = (amount: string): Draft => ({ ...ROSA, amount });

describe('Screen 4 utang', () => {
  it('needs a customer name before moving on', () => {
    expect(primaryAction(atUtang(), EMPTY_DRAFT, NOW)).toEqual({ type: 'issue', issue: 'customer' });
  });

  it('adds the customer once, when leaving the phone sub-step', () => {
    const state = withRosa();
    expect(state.sandbox.customers).toEqual([{ id: expect.any(Number), name: 'Aling Rosa', phone: '' }]);
    // Back leaves the screen; coming in again replays it from the start.
    const again = pressTo(run(state, [{ type: 'back' }]), 'utang.cart', ROSA);
    expect(again.sandbox.customers).toHaveLength(1);
  });

  it('lights both items, and the flow waits until each is full', () => {
    const state = withRosa();
    const bigas = seedProductId('bigas');
    const softdrinks = seedProductId('softdrinks');
    expect(tapTargets(state).map((t) => t.productId)).toEqual([softdrinks, bigas]);
    const first = tileAction(state, bigas, 1)!;
    expect('advanceFrom' in first).toBe(false);
    const half = run(state, [first]);
    expect(at(half)).toBe('utang.cart');
    const last = tileAction(half, softdrinks, 1)!;
    expect('advanceFrom' in last).toBe(true);
    expect(at(run(half, [last]))).toBe('utang.credit');
  });

  it('refuses a tile that is not lit', () => {
    expect(tileAction(withRosa(), 99, 1)).toBeNull();
  });

  it('records the full order as one credit entry on the suki', () => {
    const done = press(pressTo(withRosa(), 'utang.confirm', ROSA), ROSA);
    expect(at(done)).toBe('utang.balance');
    const customer = practiceCustomer(done.sandbox)!;
    expect(balanceOf(done.sandbox, customer.id)).toBe(85);
    expect(done.sandbox.ledger).toHaveLength(1);
    expect(done.sandbox.cart).toHaveLength(0);
  });
});

describe('Screen 5 payment', () => {
  const atAmount = () => pressTo(withRosa(), 'payment.amount', ROSA);

  it('asks for the story amount, then for what is still owed', () => {
    expect(expectedPayment(atAmount())).toBe(20);
    const partial = press(atAmount(), ROSA);
    expect(at(partial)).toBe('payment.partialDone');
    const next = pressTo(partial, 'payment.nextDay', ROSA);
    expect(expectedPayment(next)).toBe(65);
    expect(paymentText(next, ROSA)).toBe('65');
  });

  it('refuses a wrong, empty or too large amount without recording it', () => {
    const state = atAmount();
    expect(primaryAction(state, typed('30'), NOW)).toEqual({ type: 'issue', issue: 'amountMatch' });
    expect(primaryAction(state, typed('0'), NOW)).toEqual({ type: 'issue', issue: 'amount' });
    expect(primaryAction(state, typed('500'), NOW)).toEqual({ type: 'issue', issue: 'overpay' });
  });

  it('clears the balance with two payments and keeps three ledger rows', () => {
    const cleared = pressTo(withRosa(), 'payment.cleared', ROSA);
    const customer = practiceCustomer(cleared.sandbox)!;
    expect(balanceOf(cleared.sandbox, customer.id)).toBe(0);
    const ledger = pressTo(cleared, 'payment.ledger', ROSA);
    expect(ledger.sandbox.ledger.map((e) => e.kind)).toEqual(['credit', 'payment', 'payment']);
  });
});

describe('spotlight targets for Screens 4 and 5', () => {
  it('lights the cart rows on the cart sub-step and the balance once cleared', () => {
    expect(targetFor(withRosa())).toBe(TARGET.cartRows);
    expect(targetFor(pressTo(withRosa(), 'payment.cleared', ROSA))).toBe(TARGET.balance);
  });
});

const atRestock = () => pressTo(withRosa(), 'restock.story', ROSA);
const typedQty = (qty: string): Draft => ({ ...ROSA, qty });

describe('Screen 6 restock', () => {
  it('opens on the stock the sale left, 23', () => {
    expect(ownerProduct(atRestock().sandbox)!.stock).toBe(23);
  });

  it('asks for the story quantity until the owner changes it', () => {
    expect(restockQtyText(ROSA)).toBe('10');
    expect(restockQtyText(typedQty('0'))).toBe('0');
  });

  it('refuses a quantity that is zero or not a whole number, and records nothing', () => {
    const state = pressTo(atRestock(), 'restock.quantity', ROSA);
    for (const qty of ['0', '-3', '1.5']) {
      expect(primaryAction(state, typedQty(qty), NOW)).toEqual({ type: 'issue', issue: 'qty' });
    }
    expect(state.sandbox.restocks).toHaveLength(0);
  });

  it('records the restock, raises stock from 23 to 33 and keeps one history entry', () => {
    const state = pressTo(atRestock(), 'restock.quantity', ROSA);
    const done = press(state, ROSA);
    expect(at(done)).toBe('restock.done');
    expect(ownerProduct(done.sandbox)!.stock).toBe(33);
    expect(done.sandbox.restocks).toEqual([
      { id: expect.any(Number), productId: ownerProduct(done.sandbox)!.id, qty: 10, at: NOW },
    ]);
  });

  it('cannot leave the screen before the restock is recorded', () => {
    const state = pressTo(atRestock(), 'restock.quantity', ROSA);
    expect(at(press(state, ROSA))).toBe('restock.done');
    expect(at(pressTo(press(state, ROSA), 'finish.celebrate', ROSA))).toBe('finish.celebrate');
  });

  it('lights the card, the button and the quantity field in turn', () => {
    expect(targetFor(pressTo(atRestock(), 'restock.productCard', ROSA))).toBe(TARGET.productCard);
    expect(targetFor(pressTo(atRestock(), 'restock.restockButton', ROSA))).toBe(TARGET.restockButton);
    expect(targetFor(pressTo(atRestock(), 'restock.quantity', ROSA))).toBe(TARGET.qtyField);
  });
});

describe('Screen 7 finish', () => {
  const atFinish = () => pressTo(atRestock(), 'finish.ownerName', ROSA);

  it('keeps nothing by default and the kept product holds the stock the owner typed', () => {
    const state = atFinish();
    expect(productsToKeep(state.sandbox, state.keepProducts)).toEqual([]);
    expect(productsToKeep(state.sandbox, true)).toEqual([{ name: 'Kape', price: 10, stock: 25 }]);
  });
});
