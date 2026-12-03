import {
  MIN_PRACTICE_STOCK,
  PRACTICE_FIRST_PAYMENT,
  PRACTICE_RESTOCK_QTY,
  PRACTICE_SALE_QTY,
  PRACTICE_SEED_PRODUCTS,
  PRACTICE_UTANG_ORDER,
} from '@/constants';
import { formatPesos } from '@/lib/money';
import type {
  FlowAction,
  FlowPosition,
  OnboardingFlowState,
} from '@/lib/onboardingFlow';
import {
  balanceOf,
  cartQty,
  practiceProducts,
  seedProductId,
  validatePayment,
  validateRestockQty,
  validateProduct,
  type ProductField,
  type Sandbox,
} from '@/lib/onboardingSandbox';

/** What the owner has typed into the practice forms; kept as text until the step is confirmed. */
export interface Draft {
  name: string;
  price: string;
  stock: string;
  customer: string;
  phone: string;
  /** Payment amount; blank means the story's amount for this sub-step. */
  amount: string;
  /** Restock quantity; blank means the story's quantity. */
  qty: string;
}

export const EMPTY_DRAFT: Draft = {
  name: '',
  price: '',
  stock: '',
  customer: '',
  phone: '',
  amount: '',
  qty: '',
};

/**
 * Why an entry was refused. `nameTaken` is a product name that matches a store
 * item, `amountMatch` is a payment that differs from the story's amount, and
 * `notCredit` is a tap on Cash when the story needs Utang, and `qty` is a
 * restock quantity that is not a whole number above zero.
 */
export type Issue =
  | ProductField
  | 'nameTaken'
  | 'customer'
  | 'notCredit'
  | 'amount'
  | 'amountMatch'
  | 'overpay'
  | 'qty';

const ISSUE_FIELD: Record<Issue, keyof Draft | null> = {
  name: 'name',
  nameTaken: 'name',
  price: 'price',
  stock: 'stock',
  customer: 'customer',
  notCredit: null,
  amount: 'amount',
  amountMatch: 'amount',
  overpay: 'amount',
  qty: 'qty',
};

/** The form field an issue marks, or null when it belongs to no field. */
export const issueField = (issue: Issue): keyof Draft | null =>
  ISSUE_FIELD[issue];

const FIELDS: readonly ProductField[] = ['name', 'price', 'stock'];

/** Digits only text to a whole number; anything else is NaN so validation rejects it. */
const toWhole = (text: string): number =>
  /^\d+$/.test(text.trim()) ? Number(text.trim()) : Number.NaN;

/**
 * The first refused field among those asked so far (name, then price, then
 * stock). Fields after `upTo` are not asked yet, so they never raise an issue.
 */
export function draftIssue(
  draft: Draft,
  sandbox: Sandbox,
  upTo: ProductField,
): Issue | null {
  const name = draft.name.trim();
  // Screen 3 finds the owner's product and the softdrinks by name, so the two must differ.
  if (
    name &&
    sandbox.products.some(
      (p) => p.seeded && p.name.toLowerCase() === name.toLowerCase(),
    )
  ) {
    return 'nameTaken';
  }
  const found = validateProduct({
    name,
    price: toWhole(draft.price),
    stock: toWhole(draft.stock),
  });
  return found && FIELDS.indexOf(found) <= FIELDS.indexOf(upTo) ? found : null;
}

/** Sub-steps that ask one product field; the value is the last field checked there. */
const FIELD_AT: Partial<Record<string, ProductField>> = {
  'product.name': 'name',
  'product.price': 'price',
  'product.stock': 'stock',
  'product.save': 'stock',
};

export type StepAction =
  | { type: 'issue'; issue: Issue }
  /** Actions to dispatch in order; `cheer` also makes Sari hop. */
  | { type: 'dispatch'; actions: FlowAction[]; cheer: boolean };

const positionOf = (state: OnboardingFlowState): FlowPosition =>
  ({ step: state.step, subStep: state.subStep }) as FlowPosition;

/** What each tapped tile must reach before the flow moves on. */
export interface TapTarget {
  productId: number;
  qty: number;
}

/** The tiles Sari asks for on this sub-step and how many of each the cart must hold. */
export function tapTargets(state: OnboardingFlowState): TapTarget[] {
  const key = `${state.step}.${state.subStep}`;
  if (key === 'sale.tapProduct') {
    const product = practiceProducts(state.sandbox)[0];
    return product ? [{ productId: product.id, qty: PRACTICE_SALE_QTY }] : [];
  }
  if (key === 'sale.tapSoftdrinks')
    return [{ productId: seedProductId('softdrinks'), qty: 1 }];
  if (key === 'utang.cart') {
    return PRACTICE_SEED_PRODUCTS.map(({ key: seed }) => ({
      productId: seedProductId(seed),
      qty: PRACTICE_UTANG_ORDER[seed],
    }));
  }
  return [];
}

/** One add-to-cart action per unit still missing from the cart. */
function missingAdds(
  state: OnboardingFlowState,
  targets: TapTarget[],
): FlowAction[] {
  return targets.flatMap(({ productId, qty }) =>
    Array.from(
      { length: Math.max(0, qty - cartQty(state.sandbox.cart, productId)) },
      (): FlowAction => ({
        type: 'sandbox',
        op: { type: 'addToCart', productId },
      }),
    ),
  );
}

/** Adds what is missing; the last add moves the flow on. */
function fillCart(
  state: OnboardingFlowState,
  targets: TapTarget[],
): FlowAction[] {
  const at = positionOf(state);
  const adds = missingAdds(state, targets);
  const last = adds.at(-1);
  if (!last || last.type !== 'sandbox') return [{ type: 'advance', from: at }];
  return [...adds.slice(0, -1), { ...last, advanceFrom: at }];
}

/**
 * A tap on a POS tile. Only the lit tiles react, and each stops at the amount
 * the story needs; the flow moves on the moment every lit tile is full.
 */
export function tileAction(
  state: OnboardingFlowState,
  productId: number,
  delta: 1 | -1,
): FlowAction | null {
  const targets = tapTargets(state);
  const target = targets.find((t) => t.productId === productId);
  if (!target) return null;
  const have = cartQty(state.sandbox.cart, productId);
  if (delta < 0) {
    return have > 0
      ? { type: 'sandbox', op: { type: 'removeFromCart', productId } }
      : null;
  }
  if (have >= target.qty) return null;
  const full = targets.every(
    (t) =>
      cartQty(state.sandbox.cart, t.productId) +
        (t.productId === productId ? 1 : 0) >=
      t.qty,
  );
  return {
    type: 'sandbox',
    op: { type: 'addToCart', productId },
    ...(full ? { advanceFrom: positionOf(state) } : {}),
  };
}

/** The suki the story is about: the only customer the practice run adds. */
export const practiceCustomer = (sandbox: Sandbox) =>
  sandbox.customers[0] ?? null;

/** What the payment sub-steps ask for: the first partial amount, then whatever is still owed. */
export function expectedPayment(state: OnboardingFlowState): number {
  const customer = practiceCustomer(state.sandbox);
  const owed = customer ? balanceOf(state.sandbox, customer.id) : 0;
  return state.step === 'payment' && state.subStep === 'amount'
    ? PRACTICE_FIRST_PAYMENT
    : owed;
}

/** Text the payment field shows: what the owner typed, else the story's amount. */
export const paymentText = (state: OnboardingFlowState, draft: Draft): string =>
  draft.amount || String(expectedPayment(state));

/** Text the restock quantity field shows: what the owner set, else the story's quantity. */
export const restockQtyText = (draft: Draft): string =>
  draft.qty || String(PRACTICE_RESTOCK_QTY);

/** Values the issue lines and field errors interpolate. */
export function issueParams(state: OnboardingFlowState) {
  const customer = practiceCustomer(state.sandbox);
  return {
    min: MIN_PRACTICE_STOCK,
    owed: formatPesos(customer ? balanceOf(state.sandbox, customer.id) : 0),
    expected: formatPesos(expectedPayment(state)),
  };
}

/** The refusal for a payment text, or null when it matches the story. */
function paymentIssue(state: OnboardingFlowState, draft: Draft): Issue | null {
  const customer = practiceCustomer(state.sandbox);
  if (!customer) return 'customer';
  const amount = toWhole(paymentText(state, draft));
  const refused = validatePayment(state.sandbox, customer.id, amount);
  if (refused === 'amount') return 'amount';
  if (refused === 'overpay') return 'overpay';
  return amount === expectedPayment(state) ? null : 'amountMatch';
}

const dispatch = (actions: FlowAction[], cheer = false): StepAction => ({
  type: 'dispatch',
  actions,
  cheer,
});

/**
 * What the action bar's primary button does on this sub-step. It performs the
 * step itself (checks a field, fills the cart, saves, records the sale or the
 * payment), so a screen-reader user can finish every step without touching the
 * work area.
 */
export function primaryAction(
  state: OnboardingFlowState,
  draft: Draft,
  now: string,
): StepAction {
  const at = positionOf(state);
  const advance = dispatch([{ type: 'advance', from: at }]);
  const key = `${state.step}.${state.subStep}`;

  const field = FIELD_AT[key];
  if (field) {
    const issue = draftIssue(draft, state.sandbox, field);
    if (issue) return { type: 'issue', issue };
    if (key !== 'product.save') return advance;
    return dispatch(
      [
        {
          type: 'sandbox',
          op: {
            type: 'addProduct',
            name: draft.name,
            price: toWhole(draft.price),
            stock: toWhole(draft.stock),
          },
          advanceFrom: at,
        },
      ],
      true,
    );
  }

  const targets = tapTargets(state);
  if (targets.length > 0) return dispatch(fillCart(state, targets), true);

  switch (key) {
    case 'sale.confirm':
      return dispatch(
        [
          {
            type: 'sandbox',
            op: { type: 'recordSale', payment: 'cash', at: now },
            advanceFrom: at,
          },
        ],
        true,
      );
    case 'utang.customerName':
      return draft.customer.trim()
        ? advance
        : { type: 'issue', issue: 'customer' };
    case 'utang.customerPhone':
      // A resumed or revisited run already has Aling Rosa; adding her twice would double the list.
      return practiceCustomer(state.sandbox)
        ? advance
        : dispatch(
            [
              {
                type: 'sandbox',
                op: {
                  type: 'addCustomer',
                  name: draft.customer,
                  phone: draft.phone,
                },
                advanceFrom: at,
              },
            ],
            true,
          );
    case 'utang.confirm': {
      const customer = practiceCustomer(state.sandbox);
      if (!customer) return { type: 'issue', issue: 'customer' };
      // A cart emptied by a resumed run is refilled first, so the entry always totals the story's order.
      const adds = missingAdds(
        state,
        tapTargets({ ...state, subStep: 'cart' } as OnboardingFlowState),
      );
      return dispatch(
        [
          ...adds,
          {
            type: 'sandbox',
            op: {
              type: 'recordSale',
              payment: 'credit',
              customerId: customer.id,
              at: now,
            },
            advanceFrom: at,
          },
        ],
        true,
      );
    }
    case 'payment.amount':
    case 'payment.nextDay': {
      const issue = paymentIssue(state, draft);
      const customer = practiceCustomer(state.sandbox);
      if (issue || !customer)
        return { type: 'issue', issue: issue ?? 'customer' };
      return dispatch(
        [
          {
            type: 'sandbox',
            op: {
              type: 'recordPayment',
              customerId: customer.id,
              amount: toWhole(paymentText(state, draft)),
              at: now,
            },
            advanceFrom: at,
          },
        ],
        true,
      );
    }
    case 'restock.quantity': {
      const product = ownerProduct(state.sandbox);
      const qty = toWhole(restockQtyText(draft));
      if (!validateRestockQty(qty)) return { type: 'issue', issue: 'qty' };
      if (!product) return advance;
      return dispatch(
        [
          {
            type: 'sandbox',
            op: { type: 'restock', productId: product.id, qty, at: now },
            advanceFrom: at,
          },
        ],
        true,
      );
    }
    default:
      return advance;
  }
}

/** The product the owner added, or null before Save. */
export const ownerProduct = (sandbox: Sandbox) =>
  practiceProducts(sandbox)[0] ?? null;
