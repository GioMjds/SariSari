import { PRACTICE_SALE_QTY } from '@/constants';
import type { FlowAction, FlowPosition, OnboardingFlowState } from '@/lib/onboardingFlow';
import {
  cartQty,
  practiceProducts,
  seedProductId,
  validateProduct,
  type ProductField,
  type Sandbox,
} from '@/lib/onboardingSandbox';

/** What the owner has typed into the Screen 2 form; kept as text until Save. */
export interface Draft {
  name: string;
  price: string;
  stock: string;
}

export const EMPTY_DRAFT: Draft = { name: '', price: '', stock: '' };

/** Why a field was refused; `nameTaken` is a name that matches a store item. */
export type Issue = ProductField | 'nameTaken';

export const issueField = (issue: Issue): ProductField =>
  issue === 'nameTaken' ? 'name' : issue;

const FIELDS: readonly ProductField[] = ['name', 'price', 'stock'];

/** Digits only text to a whole number; anything else is NaN so validation rejects it. */
const toWhole = (text: string): number =>
  /^\d+$/.test(text.trim()) ? Number(text.trim()) : Number.NaN;

/**
 * The first refused field among those asked so far (name, then price, then
 * stock). Fields after `upTo` are not asked yet, so they never raise an issue.
 */
export function draftIssue(draft: Draft, sandbox: Sandbox, upTo: ProductField): Issue | null {
  const name = draft.name.trim();
  // Screen 3 finds the owner's product and the softdrinks by name, so the two must differ.
  if (name && sandbox.products.some((p) => p.seeded && p.name.toLowerCase() === name.toLowerCase())) {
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

/** Adds one unit per action until `productId` holds `qty`; the last one moves the flow on. */
function fillCart(state: OnboardingFlowState, productId: number, qty: number): FlowAction[] {
  const at = positionOf(state);
  const need = qty - cartQty(state.sandbox.cart, productId);
  if (need <= 0) return [{ type: 'advance', from: at }];
  return Array.from({ length: need }, (_, i): FlowAction => ({
    type: 'sandbox',
    op: { type: 'addToCart', productId },
    ...(i === need - 1 ? { advanceFrom: at } : {}),
  }));
}

/** The tile Sari asks for on this sub-step and how many of it the cart must hold. */
export function tapTarget(state: OnboardingFlowState): { productId: number; qty: number } | null {
  if (state.step !== 'sale') return null;
  if (state.subStep === 'tapProduct') {
    const product = practiceProducts(state.sandbox)[0];
    return product ? { productId: product.id, qty: PRACTICE_SALE_QTY } : null;
  }
  if (state.subStep === 'tapSoftdrinks') return { productId: seedProductId('softdrinks'), qty: 1 };
  return null;
}

/**
 * A tap on a POS tile. Only the lit tile reacts, and it stops at the amount
 * Mang Ben takes; the flow moves on the moment that amount is reached.
 */
export function tileAction(
  state: OnboardingFlowState,
  productId: number,
  delta: 1 | -1,
): FlowAction | null {
  const target = tapTarget(state);
  if (!target || target.productId !== productId) return null;
  const have = cartQty(state.sandbox.cart, productId);
  if (delta < 0) {
    return have > 0 ? { type: 'sandbox', op: { type: 'removeFromCart', productId } } : null;
  }
  if (have >= target.qty) return null;
  return {
    type: 'sandbox',
    op: { type: 'addToCart', productId },
    ...(have + 1 === target.qty ? { advanceFrom: positionOf(state) } : {}),
  };
}

/**
 * What the action bar's primary button does on this sub-step. It performs the
 * step itself (checks a field, fills the cart, saves, records the sale), so a
 * screen-reader user can finish every step without touching the work area.
 */
export function primaryAction(
  state: OnboardingFlowState,
  draft: Draft,
  now: string,
): StepAction {
  const at = positionOf(state);
  const advance: StepAction = { type: 'dispatch', actions: [{ type: 'advance', from: at }], cheer: false };
  const key = `${state.step}.${state.subStep}`;

  const field = FIELD_AT[key];
  if (field) {
    const issue = draftIssue(draft, state.sandbox, field);
    if (issue) return { type: 'issue', issue };
    if (key !== 'product.save') return advance;
    return {
      type: 'dispatch',
      cheer: true,
      actions: [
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
    };
  }

  const target = tapTarget(state);
  if (target) {
    return { type: 'dispatch', cheer: true, actions: fillCart(state, target.productId, target.qty) };
  }
  if (key === 'sale.confirm') {
    return {
      type: 'dispatch',
      cheer: true,
      actions: [{ type: 'sandbox', op: { type: 'recordSale', payment: 'cash', at: now }, advanceFrom: at }],
    };
  }
  return advance;
}

/** The product the owner added, or null before Save. */
export const ownerProduct = (sandbox: Sandbox) => practiceProducts(sandbox)[0] ?? null;
